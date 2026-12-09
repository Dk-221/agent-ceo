import asyncio
import json
from pathlib import Path
from typing import Dict

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from agents.base import AgentExecutionError
from config import get_settings
from orchestrator import AgentOrchestrator
from schemas import (
    DeterministicCheckResult,
    EventRequest,
    ExecutionEvent,
    PlanResponse,
    ValidatePlanRequest,
)
from validators import run_deterministic_validation

settings = get_settings()
limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="Agent CEO API",
    description="Multi-Agent AI Event Planner (Mastermind, Workhorse, Devil's Advocate)",
    version="1.0.0",
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ephemeral in-memory cache for GET /api/plan/{plan_id}
PLAN_STORE: Dict[str, PlanResponse] = {}


@app.get("/health")
async def health_check() -> dict:
    live_available = settings.has_gemini_key and not settings.force_demo_mode
    return {
        "status": "ok",
        "service": "agent-ceo-backend",
        "live_ai_available": live_available,
        "default_mode": "live" if live_available else "demo",
        "gemini_model": settings.gemini_model,
        "timeout_seconds": settings.gemini_timeout_seconds,
    }


@app.post("/api/plan", response_model=PlanResponse)
@limiter.limit("30/minute")
async def create_event_plan(request: Request, payload: EventRequest) -> PlanResponse:
    orchestrator = AgentOrchestrator(settings)
    try:
        result = await orchestrator.execute(payload)
    except AgentExecutionError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    PLAN_STORE[result.plan_id] = result
    return result


@app.post("/api/plan/stream")
@limiter.limit("30/minute")
async def stream_event_plan(request: Request, payload: EventRequest) -> StreamingResponse:
    """Server-Sent Events endpoint emitting real backend agent events and final PlanResponse."""
    orchestrator = AgentOrchestrator(settings)
    queue: asyncio.Queue = asyncio.Queue()

    async def on_event(ev: ExecutionEvent) -> None:
        await queue.put({"type": "event", "data": ev.model_dump(mode="json")})

    async def runner() -> None:
        try:
            result = await orchestrator.execute(payload, on_event=on_event)
            PLAN_STORE[result.plan_id] = result
            await queue.put({"type": "result", "data": result.model_dump(mode="json")})
        except AgentExecutionError as exc:
            await queue.put({"type": "error", "data": {"message": str(exc)}})
        except Exception as exc:
            await queue.put({"type": "error", "data": {"message": f"Unexpected server error: {exc}"}})
        finally:
            await queue.put(None)

    asyncio.create_task(runner())

    async def event_generator():
        while True:
            item = await queue.get()
            if item is None:
                break
            yield f"data: {json.dumps(item)}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@app.get("/api/plan/{plan_id}", response_model=PlanResponse)
async def get_event_plan(plan_id: str) -> PlanResponse:
    plan = PLAN_STORE.get(plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail=f"Plan '{plan_id}' not found.")
    return plan


@app.post("/api/validate", response_model=DeterministicCheckResult)
@limiter.limit("60/minute")
async def validate_plan(request: Request, payload: ValidatePlanRequest) -> DeterministicCheckResult:
    return run_deterministic_validation(payload.event_input, payload.plan)


# Optional bundled frontend serving for single-container deployments (e.g. Cloud Run)
STATIC_FRONTEND_DIR = Path(__file__).resolve().parent / "static_frontend"
if STATIC_FRONTEND_DIR.is_dir():
    assets_dir = STATIC_FRONTEND_DIR / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="static-assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        candidate = (STATIC_FRONTEND_DIR / full_path).resolve()
        if full_path and candidate.is_file() and STATIC_FRONTEND_DIR in candidate.parents:
            return FileResponse(candidate)
        return FileResponse(STATIC_FRONTEND_DIR / "index.html")
