from datetime import date
import sys
from pathlib import Path
from typing import List

from fastapi.testclient import TestClient
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from config import Settings
from main import app
from orchestrator import AgentOrchestrator
from schemas import (
    BudgetItem,
    ChecklistItem,
    DeterministicCheckResult,
    DevilsAdvocateFeedback,
    EventRequest,
    MastermindBrief,
    ScheduleItem,
    TaskAssignment,
    ValidationIssue,
    WorkhorsePlan,
)
from agents.devils_advocate import merge_deterministic_and_semantic_feedback


client = TestClient(app)


def test_health_endpoint():
    resp = client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["default_mode"] in ("demo", "live")


@pytest.mark.parametrize(
    "name,etype,budget,guests,duration",
    [
        ("College AI Workshop", "Workshop", 20000, 100, 4.0),
        ("TechNova Annual College Fest", "College Fest", 100000, 500, 8.0),
        ("Aarav 21st Birthday Bash", "Birthday Party", 10000, 30, 3.5),
    ],
)
def test_demo_mode_scenarios_and_revision_loop(name, etype, budget, guests, duration):
    payload = {
        "event_name": name,
        "event_type": etype,
        "event_date": "2026-12-28",
        "event_start_time": "10:00",
        "event_duration_hours": duration,
        "total_budget_inr": budget,
        "guest_count": guests,
        "mode": "demo",
    }
    resp = client.post("/api/plan", json=payload)
    assert resp.status_code == 200
    data = resp.json()

    # Demo mode label must be explicit
    assert data["mode_used"] == "demo"
    assert "DEMO MODE" in data["mode_label"]

    # Should have caught Cycle 1 issue and approved in Cycle 2
    assert data["review_cycles_completed"] == 2
    assert data["approval_status"] == "APPROVED"
    assert data["audit_summary"]["total_issues_identified"] >= 2
    assert data["audit_summary"]["issues_corrected"] >= 2
    assert data["audit_summary"]["unresolved_count"] == 0

    # Budget never overruns in approved plan
    assert data["budget_summary"]["total_allocated_inr"] <= budget + 1.0
    assert data["budget_summary"]["contingency_inr"] > 0

    # Schedule, budget, checklist all populated
    assert len(data["plan"]["schedule"]) >= 4
    assert len(data["plan"]["budget_allocation"]) >= 5
    phases = {t["phase"] for t in data["plan"]["checklist"]}
    assert phases == {"Before Event", "During Event", "After Event"}

    # GET /api/plan/{plan_id} works
    get_resp = client.get(f"/api/plan/{data['plan_id']}")
    assert get_resp.status_code == 200
    assert get_resp.json()["plan_id"] == data["plan_id"]


def test_invalid_inputs_rejected():
    bad_payloads = [
        {
            "event_name": "X",  # too short
            "event_type": "Workshop",
            "event_date": "2026-12-28",
            "event_start_time": "10:00",
            "event_duration_hours": 4,
            "total_budget_inr": 20000,
            "guest_count": 50,
        },
        {
            "event_name": "Valid Event",
            "event_type": "Workshop",
            "event_date": "2026-12-28",
            "event_start_time": "10:00",
            "event_duration_hours": 4,
            "total_budget_inr": -500,  # negative budget
            "guest_count": 50,
        },
        {
            "event_name": "Valid Event",
            "event_type": "Workshop",
            "event_date": "2026-12-28",
            "event_start_time": "25:99",  # invalid time
            "event_duration_hours": 4,
            "total_budget_inr": 20000,
            "guest_count": 0,  # zero guests
        },
    ]
    for bad in bad_payloads:
        resp = client.post("/api/plan", json=bad)
        assert resp.status_code == 422


def test_missing_api_key_handled_gracefully():
    # Auto mode should fall back to demo mode cleanly without crashing
    resp_auto = client.post(
        "/api/plan",
        json={
            "event_name": "Auto Fallback Check",
            "event_type": "Workshop",
            "event_date": "2026-12-28",
            "event_start_time": "09:00",
            "event_duration_hours": 3,
            "total_budget_inr": 15000,
            "guest_count": 40,
            "mode": "auto",
        },
    )
    assert resp_auto.status_code == 200
    assert resp_auto.json()["mode_used"] == "demo"

    # Explicit live mode without key should return 503 with clear diagnostic
    resp_live = client.post(
        "/api/plan",
        json={
            "event_name": "Live Key Missing Check",
            "event_type": "Workshop",
            "event_date": "2026-12-28",
            "event_start_time": "09:00",
            "event_duration_hours": 3,
            "total_budget_inr": 15000,
            "guest_count": 40,
            "mode": "live",
        },
    )
    assert resp_live.status_code == 503
    assert "GEMINI_API_KEY" in resp_live.json()["detail"]


def test_live_orchestration_overrun_correction_and_max_cycle_escalation():
    import asyncio
    asyncio.run(_run_live_orchestration_overrun_correction_and_max_cycle_escalation())


async def _run_live_orchestration_overrun_correction_and_max_cycle_escalation():
    """Deliberately simulate a live-mode Workhorse budget overrun -> Devil's Advocate rejection ->
    Mastermind delegation -> Workhorse correction -> Devil's Advocate approval."""

    class StubMastermind:
        def __init__(self):
            self.calls: List[str] = []

        async def analyze_and_delegate(self, event_input: EventRequest) -> MastermindBrief:
            self.calls.append("analyze")
            return MastermindBrief(
                event_analysis="Test analysis",
                planning_objectives=["Stay within ₹20,000"],
                task_assignments=[
                    TaskAssignment(
                        agent="WORKHORSE",
                        responsibility="Plan event",
                        deliverable="WorkhorsePlan",
                        constraints=["<= 20000"],
                    )
                ],
                constraints=["Budget <= 20000"],
                execution_status="Delegated",
            )

        async def coordinate_revision(
            self, event_input, previous_brief, current_plan, feedback, cycle
        ) -> MastermindBrief:
            self.calls.append(f"revise-{cycle}")
            return MastermindBrief(
                event_analysis=previous_brief.event_analysis,
                planning_objectives=previous_brief.planning_objectives,
                task_assignments=previous_brief.task_assignments,
                constraints=previous_brief.constraints,
                execution_status=f"Delegated Cycle {cycle}",
                revision_directives=["Fix budget overrun immediately"],
            )

    def make_plan(venue_amt: float) -> WorkhorsePlan:
        return WorkhorsePlan(
            schedule=[
                ScheduleItem(
                    activity_name="Setup & Check-in",
                    start_time="09:00",
                    end_time="09:30",
                    duration_minutes=30,
                    description="Setup",
                    required_resources=["Mic"],
                ),
                ScheduleItem(
                    activity_name="Main Workshop",
                    start_time="09:30",
                    end_time="12:30",
                    duration_minutes=180,
                    description="Workshop",
                    required_resources=["Projector"],
                ),
                ScheduleItem(
                    activity_name="Cleanup & Wrap-up",
                    start_time="12:30",
                    end_time="13:00",
                    duration_minutes=30,
                    description="Cleanup",
                    required_resources=["Bins"],
                ),
            ],
            budget_allocation=[
                BudgetItem(
                    category="Venue",
                    allocated_amount_inr=venue_amt,
                    percentage=round((venue_amt / 20000.0) * 100, 2),
                    explanation="Hall",
                ),
                BudgetItem(
                    category="Contingency",
                    allocated_amount_inr=2000.0,
                    percentage=10.0,
                    explanation="Reserve",
                ),
            ],
            checklist=[
                ChecklistItem(
                    id="1", task_name="Book", description="Book", priority="High", deadline="2026-12-15", phase="Before Event"
                ),
                ChecklistItem(
                    id="2", task_name="Run", description="Run", priority="High", deadline="2026-12-20", phase="During Event"
                ),
                ChecklistItem(
                    id="3", task_name="Clean", description="Clean", priority="Medium", deadline="2026-12-20", phase="After Event"
                ),
            ],
        )

    class StubWorkhorse:
        def __init__(self, fail_forever: bool = False):
            self.fail_forever = fail_forever

        async def generate_plan(self, event_input, brief) -> WorkhorsePlan:
            return make_plan(22000.0)  # Total 24,000 > 20,000!

        async def revise_plan(self, event_input, brief, previous_plan, feedback, cycle) -> WorkhorsePlan:
            return make_plan(22000.0 if self.fail_forever else 18000.0)  # 18,000 + 2,000 = 20,000

    class StubDevilsAdvocate:
        async def audit_plan(
            self,
            event_input: EventRequest,
            brief: MastermindBrief,
            plan: WorkhorsePlan,
            deterministic_result: DeterministicCheckResult,
            cycle: int,
        ) -> DevilsAdvocateFeedback:
            # Even if LLM tried to approve, merge_deterministic_and_semantic_feedback must block!
            sem = DevilsAdvocateFeedback(
                validation_status="APPROVED",
                issues_detected=[],
                summary_explanation="Semantic check complete.",
            )
            return merge_deterministic_and_semantic_feedback(deterministic_result, sem)

    settings = Settings(gemini_api_key="test-key-present", force_demo_mode=False)
    event = EventRequest(
        event_name="Overrun Test Workshop",
        event_type="Workshop",
        event_date=date(2026, 12, 20),
        event_start_time="09:00",
        event_duration_hours=4.0,
        total_budget_inr=20000.0,
        guest_count=100,
        mode="live",
    )

    # Case 1: Fixed in Cycle 2
    orch_ok = AgentOrchestrator(
        settings,
        mastermind=StubMastermind(),
        workhorse=StubWorkhorse(fail_forever=False),
        devils_advocate=StubDevilsAdvocate(),
    )
    res_ok = await orch_ok.execute(event)
    assert res_ok.review_cycles_completed == 2
    assert res_ok.approval_status == "APPROVED"
    assert res_ok.budget_summary.total_allocated_inr == 20000.0

    # Case 2: Never fixed -> Max 3 cycles -> REQUIRES_HUMAN_REVIEW
    orch_fail = AgentOrchestrator(
        settings,
        mastermind=StubMastermind(),
        workhorse=StubWorkhorse(fail_forever=True),
        devils_advocate=StubDevilsAdvocate(),
    )
    res_fail = await orch_fail.execute(event)
    assert res_fail.review_cycles_completed == 3
    assert res_fail.approval_status == "REQUIRES_HUMAN_REVIEW"
    assert len(res_fail.unresolved_issues) >= 1
