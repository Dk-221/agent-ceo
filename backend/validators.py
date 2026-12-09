from typing import List, Tuple
from schemas import (
    BudgetSummary,
    DeterministicCheckResult,
    EventRequest,
    ScheduleItem,
    ValidationIssue,
    WorkhorsePlan,
)


def _to_minutes(hhmm: str) -> int:
    hours_str, mins_str = hhmm.split(":")
    return int(hours_str) * 60 + int(mins_str)


def _normalize_schedule_intervals(
    schedule: List[ScheduleItem], event_start_time: str
) -> List[Tuple[int, int, ScheduleItem]]:
    """Convert HH:MM schedule items into continuous timeline minutes relative to midnight,
    handling midnight rollover when events run past 23:59."""
    event_start_min = _to_minutes(event_start_time)
    intervals: List[Tuple[int, int, ScheduleItem]] = []
    day_offset = 0
    prev_start = None

    for item in schedule:
        s_min = _to_minutes(item.start_time) + day_offset
        e_min = _to_minutes(item.end_time) + day_offset

        # If activity starts way earlier than previous start or event start (e.g. 00:30 after 23:00), roll day
        if prev_start is not None and s_min + 360 < prev_start:
            day_offset += 1440
            s_min += 1440
            e_min += 1440
        elif prev_start is None and s_min + 360 < event_start_min:
            day_offset += 1440
            s_min += 1440
            e_min += 1440

        if e_min <= s_min:
            e_min += 1440

        prev_start = s_min
        intervals.append((s_min, e_min, item))

    return intervals


def compute_budget_summary(plan: WorkhorsePlan, total_budget_inr: float) -> BudgetSummary:
    total_allocated = round(sum(item.allocated_amount_inr for item in plan.budget_allocation), 2)
    remaining = round(total_budget_inr - total_allocated, 2)
    contingency_inr = round(
        sum(
            item.allocated_amount_inr
            for item in plan.budget_allocation
            if "contingency" in item.category.lower() or "reserve" in item.category.lower()
        ),
        2,
    )
    contingency_pct = round((contingency_inr / total_budget_inr) * 100, 2) if total_budget_inr > 0 else 0.0
    utilization_pct = round((total_allocated / total_budget_inr) * 100, 2) if total_budget_inr > 0 else 0.0
    return BudgetSummary(
        total_budget_inr=round(total_budget_inr, 2),
        total_allocated_inr=total_allocated,
        remaining_inr=remaining,
        contingency_inr=contingency_inr,
        contingency_percentage=contingency_pct,
        utilization_percentage=utilization_pct,
    )


def run_deterministic_validation(
    event_input: EventRequest, plan: WorkhorsePlan
) -> DeterministicCheckResult:
    """Perform objective mathematical and structural validation on WorkhorsePlan."""
    issues: List[ValidationIssue] = []
    missing_fields: List[str] = []
    issue_idx = 1

    def add_issue(
        category: str,
        severity: str,
        title: str,
        explanation: str,
        correction: str,
    ) -> None:
        nonlocal issue_idx
        issues.append(
            ValidationIssue(
                id=f"DET-{issue_idx:03d}",
                category=category,  # type: ignore[arg-type]
                severity=severity,  # type: ignore[arg-type]
                title=title,
                explanation=explanation,
                recommended_correction=correction,
                source="Deterministic Validator",
            )
        )
        issue_idx += 1

    # 1. Structural completeness checks
    if not plan.schedule:
        missing_fields.append("schedule")
        add_issue(
            "Schedule",
            "Critical",
            "Empty event schedule",
            "No schedule activities were generated.",
            "Generate a complete chronological schedule covering setup, main program, breaks, and cleanup.",
        )

    if not plan.budget_allocation:
        missing_fields.append("budget_allocation")
        add_issue(
            "Budget",
            "Critical",
            "Empty budget allocation",
            "No budget categories were provided.",
            "Allocate the budget across core event categories including a contingency reserve.",
        )

    if not plan.checklist:
        missing_fields.append("checklist")
        add_issue(
            "Checklist",
            "Critical",
            "Empty task checklist",
            "No operational checklist tasks were generated.",
            "Provide tasks across Before Event, During Event, and After Event phases.",
        )

    # 2. Budget mathematical checks
    total_allocated = round(sum(b.allocated_amount_inr for b in plan.budget_allocation), 2)
    budget_limit = round(event_input.total_budget_inr, 2)
    budget_within_limit = total_allocated <= (budget_limit + 1.0)

    if not budget_within_limit:
        overrun = round(total_allocated - budget_limit, 2)
        add_issue(
            "Budget",
            "Critical",
            "Total budget overrun detected",
            f"Allocated budget (₹{total_allocated:,.2f}) exceeds total budget (₹{budget_limit:,.2f}) by ₹{overrun:,.2f}.",
            f"Reduce non-essential category allocations by at least ₹{overrun:,.2f} so total allocated does not exceed ₹{budget_limit:,.2f}.",
        )

    if plan.budget_allocation and total_allocated <= 0:
        add_issue(
            "Budget",
            "Critical",
            "Zero total budget allocated",
            "Total allocated amount is ₹0, which is invalid for event execution.",
            "Allocate realistic amounts across required categories within the total budget.",
        )

    for item in plan.budget_allocation:
        expected_pct = (item.allocated_amount_inr / budget_limit) * 100 if budget_limit > 0 else 0.0
        if abs(item.percentage - expected_pct) > 1.5:
            add_issue(
                "Budget",
                "Medium",
                f"Percentage calculation mismatch in {item.category}",
                f"Category '{item.category}' reports {item.percentage:.2f}%, but ₹{item.allocated_amount_inr:,.2f} of ₹{budget_limit:,.2f} is {expected_pct:.2f}%.",
                f"Update '{item.category}' percentage to {expected_pct:.2f}%.",
            )

    has_contingency = any(
        "contingency" in b.category.lower() or "reserve" in b.category.lower()
        for b in plan.budget_allocation
    )
    contingency_amt = sum(
        b.allocated_amount_inr
        for b in plan.budget_allocation
        if "contingency" in b.category.lower() or "reserve" in b.category.lower()
    )
    if not has_contingency or contingency_amt <= 0:
        add_issue(
            "Budget",
            "High",
            "Missing contingency reserve",
            "No positive Contingency allocation was found to absorb unexpected costs.",
            "Reserve 5%–10% of the total budget under a Contingency category.",
        )

    # 3. Schedule overlap, duration, and setup/cleanup checks
    expected_duration_minutes = int(round(event_input.event_duration_hours * 60))
    overlap_count = 0
    total_schedule_minutes = 0

    if plan.schedule:
        intervals = _normalize_schedule_intervals(plan.schedule, event_input.event_start_time)
        sorted_intervals = sorted(intervals, key=lambda x: x[0])

        for s_min, e_min, item in sorted_intervals:
            calc_duration = e_min - s_min
            if abs(calc_duration - item.duration_minutes) > 2:
                add_issue(
                    "Schedule",
                    "Medium",
                    f"Duration mismatch for '{item.activity_name}'",
                    f"Reported duration is {item.duration_minutes} min, but {item.start_time}–{item.end_time} spans {calc_duration} min.",
                    f"Align duration_minutes to {calc_duration} min or adjust start/end times.",
                )
            if not item.required_resources:
                add_issue(
                    "Schedule",
                    "Low",
                    f"Missing required resources for '{item.activity_name}'",
                    f"Activity '{item.activity_name}' has an empty required_resources list.",
                    "List concrete equipment, staff, or materials needed for this activity.",
                )

        for idx in range(1, len(sorted_intervals)):
            prev_s, prev_e, prev_item = sorted_intervals[idx - 1]
            curr_s, curr_e, curr_item = sorted_intervals[idx]
            if curr_s < prev_e:
                overlap_count += 1
                overlap_mins = prev_e - curr_s
                add_issue(
                    "Schedule",
                    "Critical",
                    "Schedule overlap detected",
                    f"'{curr_item.activity_name}' ({curr_item.start_time}–{curr_item.end_time}) overlaps with '{prev_item.activity_name}' ({prev_item.start_time}–{prev_item.end_time}) by {overlap_mins} minutes.",
                    f"Shift '{curr_item.activity_name}' to start at or after {prev_item.end_time} or shorten '{prev_item.activity_name}'.",
                )

        first_start = sorted_intervals[0][0]
        last_end = max(iv[1] for iv in sorted_intervals)
        total_schedule_minutes = last_end - first_start

        # Allow reasonable setup/cleanup buffer (+90 min) on top of core duration
        if total_schedule_minutes > expected_duration_minutes + 120:
            add_issue(
                "Schedule",
                "High",
                "Schedule exceeds event duration limit",
                f"Total schedule spans {total_schedule_minutes} min, exceeding the requested {expected_duration_minutes} min event duration by more than 120 min.",
                f"Compress activity durations so the schedule fits within ~{expected_duration_minutes} min (plus brief setup/cleanup).",
            )
        elif total_schedule_minutes < max(30, int(expected_duration_minutes * 0.6)):
            add_issue(
                "Schedule",
                "High",
                "Schedule significantly under-covers event duration",
                f"Total schedule spans only {total_schedule_minutes} min for a {expected_duration_minutes} min event.",
                f"Expand programming, transitions, or engagement blocks to cover the full {expected_duration_minutes} min.",
            )

        activity_blob = " ".join(
            f"{item.activity_name} {item.description}".lower() for item in plan.schedule
        )
        if not any(kw in activity_blob for kw in ["setup", "set-up", "preparation", "registration", "arrival"]):
            add_issue(
                "Schedule",
                "Medium",
                "Missing setup/preparation block",
                "No setup, preparation, or arrival buffer was found in the schedule.",
                "Add a dedicated Setup & Readiness activity before or at the start of the event.",
            )
        if not any(kw in activity_blob for kw in ["cleanup", "clean-up", "wrap", "teardown", "pack", "wind"]):
            add_issue(
                "Schedule",
                "Medium",
                "Missing cleanup/wrap-up block",
                "No cleanup, teardown, or wrap-up activity was found at the end of the schedule.",
                "Include a post-event Cleanup & Teardown block at the end of the schedule.",
            )

    # 4. Checklist phase coverage check
    if plan.checklist:
        phases_present = {task.phase for task in plan.checklist}
        for req_phase in ("Before Event", "During Event", "After Event"):
            if req_phase not in phases_present:
                missing_fields.append(f"checklist:{req_phase}")
                add_issue(
                    "Checklist",
                    "High",
                    f"Missing '{req_phase}' checklist tasks",
                    f"The checklist has no tasks assigned to the '{req_phase}' phase.",
                    f"Add actionable tasks under the '{req_phase}' phase.",
                )

    has_blocking_issue = any(i.severity in ("Critical", "High") for i in issues)
    return DeterministicCheckResult(
        passed=not has_blocking_issue and budget_within_limit and overlap_count == 0 and not missing_fields,
        budget_total_allocated=total_allocated,
        budget_limit=budget_limit,
        budget_within_limit=budget_within_limit,
        schedule_overlap_count=overlap_count,
        total_schedule_minutes=total_schedule_minutes,
        expected_duration_minutes=expected_duration_minutes,
        missing_fields=missing_fields,
        issues=issues,
    )
