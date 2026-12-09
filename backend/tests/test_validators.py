from datetime import date
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from schemas import BudgetItem, ChecklistItem, EventRequest, ScheduleItem, WorkhorsePlan
from validators import compute_budget_summary, run_deterministic_validation


def _base_event(budget: float = 20000, guests: int = 100) -> EventRequest:
    return EventRequest(
        event_name="AI & Robotics Workshop",
        event_type="Workshop",
        event_date=date(2026, 12, 20),
        event_start_time="09:00",
        event_duration_hours=4.0,
        total_budget_inr=budget,
        guest_count=guests,
    )


def _valid_plan(budget: float = 20000) -> WorkhorsePlan:
    return WorkhorsePlan(
        schedule=[
            ScheduleItem(
                activity_name="Setup & Registration",
                start_time="09:00",
                end_time="09:30",
                duration_minutes=30,
                description="Setup hall and check-in attendees.",
                required_resources=["Projector", "Registration sheets"],
            ),
            ScheduleItem(
                activity_name="Hands-on Session",
                start_time="09:30",
                end_time="12:30",
                duration_minutes=180,
                description="Core workshop labs and Q&A.",
                required_resources=["Lab PCs", "Mic"],
            ),
            ScheduleItem(
                activity_name="Cleanup & Teardown",
                start_time="12:30",
                end_time="13:00",
                duration_minutes=30,
                description="Pack AV equipment and clean hall.",
                required_resources=["Cleanup team"],
            ),
        ],
        budget_allocation=[
            BudgetItem(
                category="Venue",
                allocated_amount_inr=round(budget * 0.25, 2),
                percentage=25.0,
                explanation="Seminar hall rental",
            ),
            BudgetItem(
                category="Food and beverages",
                allocated_amount_inr=round(budget * 0.45, 2),
                percentage=45.0,
                explanation="Lunch and tea for 100 guests",
            ),
            BudgetItem(
                category="Equipment",
                allocated_amount_inr=round(budget * 0.20, 2),
                percentage=20.0,
                explanation="AV and kits",
            ),
            BudgetItem(
                category="Contingency",
                allocated_amount_inr=round(budget * 0.10, 2),
                percentage=10.0,
                explanation="Emergency reserve",
            ),
        ],
        checklist=[
            ChecklistItem(
                id="T-01",
                task_name="Book seminar hall",
                description="Reserve hall with Wi-Fi",
                priority="High",
                deadline="2026-12-10",
                phase="Before Event",
            ),
            ChecklistItem(
                id="T-02",
                task_name="Manage check-in",
                description="Scan student registrations",
                priority="High",
                deadline="2026-12-20",
                phase="During Event",
            ),
            ChecklistItem(
                id="T-03",
                task_name="Settle vendor bills",
                description="Clear final invoices",
                priority="Medium",
                deadline="2026-12-21",
                phase="After Event",
            ),
        ],
    )


def test_valid_plan_passes_deterministic_checks():
    event = _base_event(20000, 100)
    plan = _valid_plan(20000)
    res = run_deterministic_validation(event, plan)
    assert res.passed is True
    assert res.budget_within_limit is True
    assert res.schedule_overlap_count == 0
    summary = compute_budget_summary(plan, 20000)
    assert summary.total_allocated_inr == 20000.0
    assert summary.remaining_inr == 0.0
    assert summary.contingency_inr == 2000.0


def test_budget_overrun_detected():
    event = _base_event(20000, 100)
    plan = _valid_plan(25000)  # Overruns 20,000 budget!
    res = run_deterministic_validation(event, plan)
    assert res.passed is False
    assert res.budget_within_limit is False
    assert any("overrun" in issue.title.lower() for issue in res.issues)


def test_schedule_overlap_detected():
    event = _base_event(20000, 100)
    plan = _valid_plan(20000)
    # Force overlap between item 0 (09:00-09:30) and item 1 (09:15-12:30)
    plan.schedule[1].start_time = "09:15"
    plan.schedule[1].duration_minutes = 195
    res = run_deterministic_validation(event, plan)
    assert res.passed is False
    assert res.schedule_overlap_count == 1
    assert any("overlap" in issue.title.lower() for issue in res.issues)


def test_missing_cleanup_and_contingency_flagged():
    event = _base_event(20000, 100)
    plan = _valid_plan(20000)
    plan.schedule.pop()  # remove Cleanup
    plan.budget_allocation.pop()  # remove Contingency
    res = run_deterministic_validation(event, plan)
    assert res.passed is False
    titles = " ".join(i.title.lower() for i in res.issues)
    assert "cleanup" in titles
    assert "contingency" in titles
