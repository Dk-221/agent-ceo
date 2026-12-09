from datetime import date
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


EventType = Literal[
    "College Fest",
    "Workshop",
    "Conference",
    "Birthday Party",
    "Wedding",
    "Corporate Event",
    "Custom",
]


class EventRequest(BaseModel):
    event_name: str = Field(..., min_length=2, max_length=120)
    event_type: EventType
    event_date: date
    event_start_time: str = Field(..., pattern=r"^([01]\d|2[0-3]):([0-5]\d)$")
    event_duration_hours: float = Field(..., gt=0, le=72)
    total_budget_inr: float = Field(..., gt=0, le=100_000_000)
    guest_count: int = Field(..., gt=0, le=100_000)
    event_location: Optional[str] = Field(default=None, max_length=200)
    additional_requirements: Optional[str] = Field(default=None, max_length=1000)
    special_instructions: Optional[str] = Field(default=None, max_length=1000)
    food_preferences: Optional[str] = Field(default=None, max_length=300)
    event_theme: Optional[str] = Field(default=None, max_length=150)
    mode: Literal["auto", "live", "demo"] = "auto"

    @field_validator("event_name")
    @classmethod
    def clean_event_name(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Event name must be at least 2 characters.")
        return cleaned


class TaskAssignment(BaseModel):
    agent: str
    responsibility: str
    deliverable: str
    constraints: List[str] = Field(default_factory=list)


class MastermindBrief(BaseModel):
    event_analysis: str
    planning_objectives: List[str]
    task_assignments: List[TaskAssignment]
    constraints: List[str]
    execution_status: str
    revision_directives: List[str] = Field(default_factory=list)


class ScheduleItem(BaseModel):
    activity_name: str = Field(..., min_length=1, max_length=200)
    start_time: str = Field(..., pattern=r"^([01]\d|2[0-3]):([0-5]\d)$")
    end_time: str = Field(..., pattern=r"^([01]\d|2[0-3]):([0-5]\d)$")
    duration_minutes: int = Field(..., ge=1)
    description: str = Field(..., min_length=1, max_length=1000)
    required_resources: List[str] = Field(default_factory=list)


class BudgetItem(BaseModel):
    category: str = Field(..., min_length=1, max_length=80)
    allocated_amount_inr: float = Field(..., ge=0)
    percentage: float = Field(..., ge=0)
    explanation: str = Field(..., min_length=1, max_length=500)


class ChecklistItem(BaseModel):
    id: str = Field(..., min_length=1, max_length=40)
    task_name: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., min_length=1, max_length=500)
    priority: Literal["High", "Medium", "Low"]
    deadline: str = Field(..., min_length=1, max_length=60)
    phase: Literal["Before Event", "During Event", "After Event"]
    status: Literal["Pending", "In Progress", "Completed"] = "Pending"


class WorkhorsePlan(BaseModel):
    schedule: List[ScheduleItem]
    budget_allocation: List[BudgetItem]
    checklist: List[ChecklistItem]


class ValidationIssue(BaseModel):
    id: str
    category: Literal["Budget", "Schedule", "Checklist", "Overall"]
    severity: Literal["Critical", "High", "Medium", "Low"]
    title: str
    explanation: str
    recommended_correction: str
    source: Literal["Deterministic Validator", "Semantic AI Auditor"] = "Semantic AI Auditor"


class DevilsAdvocateFeedback(BaseModel):
    validation_status: Literal["APPROVED", "NEEDS_REVISION"]
    issues_detected: List[ValidationIssue] = Field(default_factory=list)
    summary_explanation: str
    recommended_corrections: List[str] = Field(default_factory=list)
    instructions_for_workhorse: List[str] = Field(default_factory=list)


class DeterministicCheckResult(BaseModel):
    passed: bool
    budget_total_allocated: float
    budget_limit: float
    budget_within_limit: bool
    schedule_overlap_count: int
    total_schedule_minutes: int
    expected_duration_minutes: int
    missing_fields: List[str] = Field(default_factory=list)
    issues: List[ValidationIssue] = Field(default_factory=list)


class BudgetSummary(BaseModel):
    total_budget_inr: float
    total_allocated_inr: float
    remaining_inr: float
    contingency_inr: float
    contingency_percentage: float
    utilization_percentage: float


class ExecutionEvent(BaseModel):
    timestamp: str
    agent: Literal["MASTERMIND", "WORKHORSE", "DEVILS_ADVOCATE", "VALIDATOR", "ORCHESTRATOR"]
    phase: str
    status: Literal["started", "in_progress", "completed", "warning", "failed"]
    message: str
    cycle: int


class CycleRecord(BaseModel):
    cycle_number: int
    mastermind_brief: MastermindBrief
    workhorse_plan: WorkhorsePlan
    deterministic_checks: DeterministicCheckResult
    devils_advocate_feedback: DevilsAdvocateFeedback


class AuditSummary(BaseModel):
    review_cycle_count: int
    total_issues_identified: int
    issues_corrected: int
    unresolved_count: int
    final_validation_decision: Literal["APPROVED", "REQUIRES_HUMAN_REVIEW"]


class PlanResponse(BaseModel):
    plan_id: str
    mode_used: Literal["live", "demo"]
    mode_label: str
    event_input: EventRequest
    approval_status: Literal["APPROVED", "REQUIRES_HUMAN_REVIEW"]
    review_cycles_completed: int
    max_cycles: int = 3
    mastermind_brief: MastermindBrief
    plan: WorkhorsePlan
    budget_summary: BudgetSummary
    final_feedback: DevilsAdvocateFeedback
    unresolved_issues: List[ValidationIssue] = Field(default_factory=list)
    audit_history: List[CycleRecord] = Field(default_factory=list)
    execution_timeline: List[ExecutionEvent] = Field(default_factory=list)
    audit_summary: AuditSummary
    created_at: str


class ValidatePlanRequest(BaseModel):
    event_input: EventRequest
    plan: WorkhorsePlan
