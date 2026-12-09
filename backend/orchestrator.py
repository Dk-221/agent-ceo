from datetime import datetime, timezone
from typing import Awaitable, Callable, List, Optional
import asyncio
import uuid

from agents.base import AgentExecutionError
from agents.devils_advocate import DevilsAdvocateAgent, merge_deterministic_and_semantic_feedback
from agents.mastermind import MastermindAgent
from agents.workhorse import WorkhorseAgent
from config import Settings
from demo_data import (
    build_demo_mastermind_cycle1,
    build_demo_mastermind_cycle2,
    build_demo_semantic_feedback_cycle1,
    build_demo_semantic_feedback_cycle2,
    build_demo_workhorse_cycle1,
    build_demo_workhorse_cycle2,
)
from schemas import (
    AuditSummary,
    CycleRecord,
    DevilsAdvocateFeedback,
    EventRequest,
    ExecutionEvent,
    MastermindBrief,
    PlanResponse,
    WorkhorsePlan,
)
from validators import compute_budget_summary, run_deterministic_validation

MAX_REVISION_CYCLES = 3
EventCallback = Callable[[ExecutionEvent], Awaitable[None]]


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


class AgentOrchestrator:
    """Centralized multi-agent workflow orchestrator with max 3 revision cycles."""

    def __init__(
        self,
        settings: Settings,
        mastermind: Optional[MastermindAgent] = None,
        workhorse: Optional[WorkhorseAgent] = None,
        devils_advocate: Optional[DevilsAdvocateAgent] = None,
    ) -> None:
        self.settings = settings
        self.mastermind = mastermind or MastermindAgent(settings)
        self.workhorse = workhorse or WorkhorseAgent(settings)
        self.devils_advocate = devils_advocate or DevilsAdvocateAgent(settings)

    def resolve_mode(self, requested_mode: str) -> str:
        if requested_mode == "demo":
            return "demo"
        if requested_mode == "live":
            if not self.settings.has_gemini_key:
                raise AgentExecutionError(
                    "Live AI mode requested, but GEMINI_API_KEY is not configured in backend/.env."
                )
            return "live"
        # "auto" mode
        if self.settings.force_demo_mode or not self.settings.has_gemini_key:
            return "demo"
        return "live"

    async def execute(
        self,
        event_input: EventRequest,
        on_event: Optional[EventCallback] = None,
    ) -> PlanResponse:
        mode_used = self.resolve_mode(event_input.mode)
        mode_label = (
            "LIVE AI MODE (Google Gemini)"
            if mode_used == "live"
            else "DEMO MODE (Deterministic Simulation — Not Live AI)"
        )

        timeline: List[ExecutionEvent] = []
        audit_history: List[CycleRecord] = []

        async def emit(
            agent: str,
            phase: str,
            status: str,
            message: str,
            cycle: int,
        ) -> None:
            ev = ExecutionEvent(
                timestamp=_utc_now(),
                agent=agent,  # type: ignore[arg-type]
                phase=phase,
                status=status,  # type: ignore[arg-type]
                message=message,
                cycle=cycle,
            )
            timeline.append(ev)
            if on_event is not None:
                await on_event(ev)

        await emit(
            "ORCHESTRATOR",
            "Initialization",
            "started",
            f"Initialized workflow in {mode_label} for '{event_input.event_name}'.",
            1,
        )

        brief: Optional[MastermindBrief] = None
        plan: Optional[WorkhorsePlan] = None
        feedback: Optional[DevilsAdvocateFeedback] = None

        for cycle in range(1, MAX_REVISION_CYCLES + 1):
            # 1. MASTERMIND
            if cycle == 1:
                await emit(
                    "MASTERMIND",
                    "Strategic Analysis & Delegation",
                    "in_progress",
                    "Analyzing budget, guest count, date, and delegating tasks to Workhorse.",
                    cycle,
                )
                if mode_used == "live":
                    brief = await self.mastermind.analyze_and_delegate(event_input)
                else:
                    await asyncio.sleep(0.15)
                    brief = build_demo_mastermind_cycle1(event_input)
                await emit(
                    "MASTERMIND",
                    "Strategic Analysis & Delegation",
                    "completed",
                    f"Completed strategic brief with {len(brief.planning_objectives)} objectives and {len(brief.constraints)} constraints.",
                    cycle,
                )
            else:
                assert brief is not None and plan is not None and feedback is not None
                await emit(
                    "MASTERMIND",
                    f"Cycle {cycle} Revision Delegation",
                    "in_progress",
                    f"Interpreting {len(feedback.issues_detected)} issue(s) from Devil's Advocate and issuing corrective directives.",
                    cycle,
                )
                if mode_used == "live":
                    brief = await self.mastermind.coordinate_revision(
                        event_input, brief, plan, feedback, cycle
                    )
                else:
                    await asyncio.sleep(0.15)
                    brief = build_demo_mastermind_cycle2(event_input, brief, feedback)
                await emit(
                    "MASTERMIND",
                    f"Cycle {cycle} Revision Delegation",
                    "completed",
                    f"Issued {len(brief.revision_directives)} revision directive(s) to Workhorse.",
                    cycle,
                )

            # 2. WORKHORSE
            if cycle == 1:
                await emit(
                    "WORKHORSE",
                    "Plan Execution",
                    "in_progress",
                    "Generating chronological schedule, INR budget breakdown, and 3-phase task checklist.",
                    cycle,
                )
                if mode_used == "live":
                    plan = await self.workhorse.generate_plan(event_input, brief)
                else:
                    await asyncio.sleep(0.2)
                    plan = build_demo_workhorse_cycle1(event_input)
                await emit(
                    "WORKHORSE",
                    "Plan Execution",
                    "completed",
                    f"Generated {len(plan.schedule)} schedule blocks, {len(plan.budget_allocation)} budget categories, and {len(plan.checklist)} tasks.",
                    cycle,
                )
            else:
                assert plan is not None and feedback is not None
                await emit(
                    "WORKHORSE",
                    f"Cycle {cycle} Plan Revision",
                    "in_progress",
                    "Revising schedule, budget allocations, and checklist per Mastermind directives.",
                    cycle,
                )
                if mode_used == "live":
                    plan = await self.workhorse.revise_plan(
                        event_input, brief, plan, feedback, cycle
                    )
                else:
                    await asyncio.sleep(0.2)
                    plan = build_demo_workhorse_cycle2(event_input)
                await emit(
                    "WORKHORSE",
                    f"Cycle {cycle} Plan Revision",
                    "completed",
                    f"Produced revised Cycle {cycle} plan.",
                    cycle,
                )

            # 3. DETERMINISTIC VALIDATOR
            await emit(
                "VALIDATOR",
                "Deterministic Math & Structure Check",
                "in_progress",
                "Verifying budget totals, INR limits, percentage math, schedule overlaps, and duration constraints.",
                cycle,
            )
            det_result = run_deterministic_validation(event_input, plan)
            await emit(
                "VALIDATOR",
                "Deterministic Math & Structure Check",
                "completed" if det_result.passed else "warning",
                (
                    f"Passed all deterministic checks (Allocated ₹{det_result.budget_total_allocated:,.2f} / ₹{det_result.budget_limit:,.2f})."
                    if det_result.passed
                    else f"Detected {len(det_result.issues)} deterministic issue(s) (Overlaps: {det_result.schedule_overlap_count}, Budget within limit: {det_result.budget_within_limit})."
                ),
                cycle,
            )

            # 4. DEVIL'S ADVOCATE
            await emit(
                "DEVILS_ADVOCATE",
                f"Cycle {cycle} Independent Audit",
                "in_progress",
                "Auditing financial realism, schedule feasibility, checklist completeness, and operational risks.",
                cycle,
            )
            if mode_used == "live":
                feedback = await self.devils_advocate.audit_plan(
                    event_input, brief, plan, det_result, cycle
                )
            else:
                await asyncio.sleep(0.15)
                sem = (
                    build_demo_semantic_feedback_cycle1(event_input)
                    if cycle == 1
                    else build_demo_semantic_feedback_cycle2(event_input)
                )
                feedback = merge_deterministic_and_semantic_feedback(det_result, sem)

            audit_history.append(
                CycleRecord(
                    cycle_number=cycle,
                    mastermind_brief=brief,
                    workhorse_plan=plan,
                    deterministic_checks=det_result,
                    devils_advocate_feedback=feedback,
                )
            )

            if feedback.validation_status == "APPROVED":
                await emit(
                    "DEVILS_ADVOCATE",
                    f"Cycle {cycle} Independent Audit",
                    "completed",
                    f"APPROVED in Cycle {cycle}! Plan meets all financial, schedule, and operational criteria.",
                    cycle,
                )
                break
            else:
                await emit(
                    "DEVILS_ADVOCATE",
                    f"Cycle {cycle} Independent Audit",
                    "warning" if cycle < MAX_REVISION_CYCLES else "failed",
                    f"NEEDS_REVISION in Cycle {cycle}: flagged {len(feedback.issues_detected)} issue(s).",
                    cycle,
                )

        assert brief is not None and plan is not None and feedback is not None

        approved = feedback.validation_status == "APPROVED"
        approval_status = "APPROVED" if approved else "REQUIRES_HUMAN_REVIEW"
        unresolved = [] if approved else list(feedback.issues_detected)

        all_issue_titles = {
            issue.title
            for rec in audit_history
            for issue in rec.devils_advocate_feedback.issues_detected
        }
        unresolved_titles = {issue.title for issue in unresolved}
        total_issues_identified = len(all_issue_titles)
        issues_corrected = max(0, total_issues_identified - len(unresolved_titles))

        await emit(
            "ORCHESTRATOR",
            "Workflow Finalization",
            "completed" if approved else "warning",
            (
                f"Plan APPROVED after {len(audit_history)} cycle(s)."
                if approved
                else f"Max {MAX_REVISION_CYCLES} cycles reached with {len(unresolved)} unresolved issue(s). Marked REQUIRES_HUMAN_REVIEW."
            ),
            len(audit_history),
        )

        budget_summary = compute_budget_summary(plan, event_input.total_budget_inr)

        return PlanResponse(
            plan_id=str(uuid.uuid4())[:12],
            mode_used=mode_used,  # type: ignore[arg-type]
            mode_label=mode_label,
            event_input=event_input,
            approval_status=approval_status,  # type: ignore[arg-type]
            review_cycles_completed=len(audit_history),
            max_cycles=MAX_REVISION_CYCLES,
            mastermind_brief=brief,
            plan=plan,
            budget_summary=budget_summary,
            final_feedback=feedback,
            unresolved_issues=unresolved,
            audit_history=audit_history,
            execution_timeline=timeline,
            audit_summary=AuditSummary(
                review_cycle_count=len(audit_history),
                total_issues_identified=total_issues_identified,
                issues_corrected=issues_corrected,
                unresolved_count=len(unresolved),
                final_validation_decision=approval_status,  # type: ignore[arg-type]
            ),
            created_at=_utc_now(),
        )
