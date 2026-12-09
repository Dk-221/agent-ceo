import asyncio
import json
import re
from typing import List, Type, TypeVar

from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import BaseModel, ValidationError

from config import Settings

T = TypeVar("T", bound=BaseModel)

FALLBACK_MODELS: List[str] = [
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-3.8-flash",
]


class AgentExecutionError(RuntimeError):
    """Raised when a live AI agent call fails, times out, or returns invalid structured output."""


def _extract_json_text(raw: str) -> str:
    text = raw.strip()
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text, re.IGNORECASE)
    if fence_match:
        return fence_match.group(1).strip()
    return text


async def call_gemini_structured(
    *,
    settings: Settings,
    system_prompt: str,
    user_prompt: str,
    response_model: Type[T],
    temperature: float = 0.35,
) -> T:
    """Invoke Google Gemini API and validate the JSON response against a Pydantic model."""
    if not settings.has_gemini_key:
        raise AgentExecutionError(
            "GEMINI_API_KEY is missing or unconfigured. Set GEMINI_API_KEY in backend/.env or use Demo Mode."
        )

    candidate_models: List[str] = []
    if settings.gemini_model:
        candidate_models.append(settings.gemini_model.strip())
    for m in FALLBACK_MODELS:
        if m not in candidate_models:
            candidate_models.append(m)

    def _sync_call() -> str:
        client = genai.Client(api_key=settings.gemini_api_key.strip())
        last_err: Exception | None = None
        for idx, model_name in enumerate(candidate_models):
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=user_prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=system_prompt,
                        temperature=temperature,
                        response_mime_type="application/json",
                        response_schema=response_model,
                    ),
                )
                if not response.text:
                    raise AgentExecutionError("Gemini returned an empty response body.")
                return response.text
            except genai_errors.ClientError as exc:
                last_err = exc
                # Retry next fallback model only on 404 model-not-found / deprecated errors
                if getattr(exc, "code", None) == 404 and idx < len(candidate_models) - 1:
                    continue
                raise
        if last_err:
            raise last_err
        raise AgentExecutionError("No Gemini model candidates available.")

    try:
        raw_text = await asyncio.wait_for(
            asyncio.to_thread(_sync_call),
            timeout=settings.gemini_timeout_seconds,
        )
    except asyncio.TimeoutError as exc:
        raise AgentExecutionError(
            f"Gemini API call timed out after {settings.gemini_timeout_seconds}s."
        ) from exc
    except AgentExecutionError:
        raise
    except Exception as exc:
        raise AgentExecutionError(f"Gemini API error: {exc}") from exc

    cleaned = _extract_json_text(raw_text)
    try:
        payload = json.loads(cleaned)
        return response_model.model_validate(payload)
    except (json.JSONDecodeError, ValidationError) as exc:
        raise AgentExecutionError(
            f"Invalid structured JSON returned by Gemini for {response_model.__name__}: {exc}"
        ) from exc
