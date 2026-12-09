from datetime import timedelta
from typing import Dict, List, Tuple

from schemas import (
    BudgetItem,
    ChecklistItem,
    DevilsAdvocateFeedback,
    EventRequest,
    MastermindBrief,
    ScheduleItem,
    TaskAssignment,
    ValidationIssue,
    WorkhorsePlan,
)


def _fmt_time(total_minutes: int) -> str:
    mins = total_minutes % 1440
    return f"{mins // 60:02d}:{mins % 60:02d}"


def _parse_minutes(hhmm: str) -> int:
    h, m = hhmm.split(":")
    return int(h) * 60 + int(m)


def _event_type_weights(event_type: str) -> List[Tuple[str, float, str]]:
    """Return realistic INR category percentages summing to 100%."""
    presets: Dict[str, List[Tuple[str, float, str]]] = {
        "Workshop": [
            ("Venue", 20.0, "Seminar hall / lab booking with seating and Wi-Fi"),
            ("Food and beverages", 28.0, "Tea/coffee breaks and working lunch/snacks for participants"),
            ("Equipment", 18.0, "Projector, PA system, extension boards, and workshop kits"),
            ("Decoration", 6.0, "Stage backdrop, standees, and directional signage"),
            ("Marketing", 8.0, "Digital posters, registration desk branding, and certificates"),
            ("Transportation", 5.0, "Speaker conveyance and material transport"),
            ("Entertainment", 4.0, "Icebreaker activity supplies and quiz prizes"),
            ("Miscellaneous", 3.0, "Stationery, badges, and printed handouts"),
            ("Contingency", 8.0, "Emergency buffer for last-minute AV or catering additions"),
        ],
        "College Fest": [
            ("Venue", 18.0, "Main auditorium, stage rigging, and outdoor stall canopies"),
            ("Food and beverages", 20.0, "Refreshments for judges, volunteers, and VIP hospitality"),
            ("Equipment", 20.0, "High-output sound, stage lighting, mics, and power backup"),
            ("Entertainment", 16.0, "Headliner artist/band, DJ, and competition prize pool"),
            ("Decoration", 9.0, "Theme arches, fest photo booth, and campus banners"),
            ("Marketing", 6.0, "Campus promotions, flex boards, reels, and passes"),
            ("Transportation", 4.0, "Guest/judge travel and stage logistics"),
            ("Miscellaneous", 2.0, "Volunteer ID cards, wristbands, and first-aid kit"),
            ("Contingency", 5.0, "Reserve for generator fuel, weather cover, or overrun"),
        ],
        "Birthday Party": [
            ("Venue", 22.0, "Party hall / lawn reservation with seating setup"),
            ("Food and beverages", 35.0, "Custom cake, snacks, main buffet, and beverages"),
            ("Decoration", 16.0, "Balloon arch, themed backdrop, fairy lights, and table centerpieces"),
            ("Entertainment", 12.0, "Music system, emcee/games, and return gifts"),
            ("Equipment", 5.0, "Bluetooth PA speaker, mic, and ambient lighting"),
            ("Transportation", 3.0, "Cake and decor pickup logistics"),
            ("Miscellaneous", 2.0, "Disposable tableware, candles, and party poppers"),
            ("Contingency", 5.0, "Buffer for extra guests or last-minute supplies"),
        ],
    }
    return presets.get(
        event_type,
        [
            ("Venue", 24.0, "Primary venue rental, seating, and basic utilities"),
            ("Food and beverages", 28.0, "Catering, refreshments, and service staff"),
            ("Equipment", 15.0, "AV equipment, microphones, screens, and power backup"),
            ("Decoration", 10.0, "Theme decor, stage backdrop, and signage"),
            ("Entertainment", 8.0, "Host/emcee, music, or engagement activities"),
            ("Marketing", 4.0, "Invitations, digital assets, and guest badges"),
            ("Transportation", 3.0, "Speaker/VIP and logistics transport"),
            ("Miscellaneous", 2.0, "Consumables, stationery, and emergency kit"),
            ("Contingency", 6.0, "Reserve fund for unforeseen operational expenses"),
        ],
    )


def build_demo_mastermind_cycle1(event_input: EventRequest) -> MastermindBrief:
    per_guest = event_input.total_budget_inr / max(1, event_input.guest_count)
    loc = event_input.event_location or "Primary Event Venue"
    return MastermindBrief(
        event_analysis=(
            f"[DEMO MODE] Planning '{event_input.event_name}' ({event_input.event_type}) on "
            f"{event_input.event_date.isoformat()} at {loc} for {event_input.guest_count} guests "
            f"across {event_input.event_duration_hours} hours with a strict ceiling of "
            f"₹{event_input.total_budget_inr:,.2f} (~₹{per_guest:,.2f}/guest)."
        ),
        planning_objectives=[
            f"Deliver a cohesive {event_input.event_duration_hours}-hour schedule starting at {event_input.event_start_time} with zero overlaps.",
            f"Allocate ₹{event_input.total_budget_inr:,.2f} across essential categories with at least 5% Contingency.",
            f"Scale catering, seating, and logistics accurately for {event_input.guest_count} attendees.",
            "Produce a phased operational checklist covering Before, During, and After Event execution.",
        ],
        task_assignments=[
            TaskAssignment(
                agent="WORKHORSE",
                responsibility="Build chronological event schedule, INR budget breakdown, and 3-phase task checklist.",
                deliverable="WorkhorsePlan (Schedule, Budget Allocation, Checklist)",
                constraints=[
                    f"Total budget must not exceed ₹{event_input.total_budget_inr:,.2f}",
                    "Include Setup and Cleanup blocks",
                    "Include Contingency reserve",
                ],
            ),
            TaskAssignment(
                agent="DEVILS_ADVOCATE",
                responsibility="Audit budget math, schedule conflicts, duration fit, and operational risks.",
                deliverable="DevilsAdvocateFeedback",
                constraints=["Flag any budget overrun, missing cleanup, or unrealistic per-guest sizing"],
            ),
        ],
        constraints=[
            f"Hard Budget Cap: ₹{event_input.total_budget_inr:,.2f} INR",
            f"Guest Capacity: {event_input.guest_count} guests",
            f"Time Window: {event_input.event_duration_hours}h starting {event_input.event_start_time}",
            "Zero overlapping schedule items",
        ],
        execution_status="Delegated initial planning tasks to Workhorse (Cycle 1)",
        revision_directives=[],
    )


def build_demo_workhorse_cycle1(event_input: EventRequest) -> WorkhorsePlan:
    """Deliberately introduce a realistic ~8% budget overrun and missing cleanup block in Cycle 1
    so Demo Mode authentically demonstrates detection, Mastermind delegation, and Cycle 2 revision."""
    start_min = _parse_minutes(event_input.event_start_time)
    total_mins = max(90, int(round(event_input.event_duration_hours * 60)))

    setup_mins = min(30, max(15, total_mins // 8))
    welcome_mins = min(30, max(15, total_mins // 8))
    break_mins = min(30, max(15, total_mins // 10))
    core_total = max(30, total_mins - setup_mins - welcome_mins - break_mins)
    part1_mins = core_total // 2
    part2_mins = core_total - part1_mins

    cursor = start_min
    schedule: List[ScheduleItem] = []

    def push_slot(name: str, dur: int, desc: str, res: List[str]) -> None:
        nonlocal cursor
        schedule.append(
            ScheduleItem(
                activity_name=name,
                start_time=_fmt_time(cursor),
                end_time=_fmt_time(cursor + dur),
                duration_minutes=dur,
                description=desc,
                required_resources=res,
            )
        )
        cursor += dur

    push_slot(
        "Venue Setup & Registration Desk Readiness",
        setup_mins,
        f"Prepare seating for {event_input.guest_count} guests, test AV/sound, and open check-in.",
        ["PA system", "Registration sheets", "Signage", "Volunteer crew"],
    )
    push_slot(
        f"Opening & Welcome for {event_input.event_name}",
        welcome_mins,
        "Guest arrival, welcome remarks, and agenda briefing.",
        ["Microphones", "Stage backdrop", "Welcome badges"],
    )
    push_slot(
        f"Core {event_input.event_type} Session — Block 1",
        part1_mins,
        f"Primary keynote/activity block tailored to {event_input.event_theme or event_input.event_type}.",
        ["Projector", "Audio mixer", "Activity kits"],
    )
    push_slot(
        "Refreshments & Networking Break",
        break_mins,
        f"Serve refreshments ({event_input.food_preferences or 'veg & non-veg snacks'}) and guest networking.",
        ["Catering counters", "Serving staff", "Water dispensers"],
    )
    # Intentionally omit Cleanup block in Cycle 1 so Devil's Advocate catches it!
    push_slot(
        f"Closing Showcase & Vote of Thanks",
        part2_mins,
        "Final interactive session, highlights, and closing remarks.",
        ["Stage lights", "Certificates/prizes", "Camera"],
    )

    weights = _event_type_weights(event_input.event_type)
    # Deliberately inflate Food & Entertainment in Cycle 1 to trigger a real ~8% overrun
    budget_items: List[BudgetItem] = []
    for cat, pct, desc in weights:
        adjusted_pct = pct + 4.0 if cat in ("Food and beverages", "Entertainment") else pct
        amt = round(event_input.total_budget_inr * (adjusted_pct / 100.0), 2)
        budget_items.append(
            BudgetItem(
                category=cat,
                allocated_amount_inr=amt,
                percentage=round(adjusted_pct, 2),
                explanation=f"[Initial Draft] {desc}",
            )
        )

    checklist = _build_demo_checklist(event_input, include_post_settlement=False)
    return WorkhorsePlan(schedule=schedule, budget_allocation=budget_items, checklist=checklist)


def build_demo_mastermind_cycle2(
    event_input: EventRequest,
    previous_brief: MastermindBrief,
    feedback: DevilsAdvocateFeedback,
) -> MastermindBrief:
    directives = [
        f"Rebalance Food & Entertainment costs so total allocation is <= ₹{event_input.total_budget_inr:,.2f}.",
        "Add an explicit post-event Cleanup & Teardown block at the end of the schedule.",
        "Add vendor settlement & feedback review tasks in the After Event checklist.",
    ]
    return MastermindBrief(
        event_analysis=previous_brief.event_analysis,
        planning_objectives=previous_brief.planning_objectives,
        task_assignments=previous_brief.task_assignments,
        constraints=previous_brief.constraints,
        execution_status="Delegated Cycle 2 corrective revisions to Workhorse",
        revision_directives=directives + feedback.instructions_for_workhorse[:2],
    )


def build_demo_workhorse_cycle2(event_input: EventRequest) -> WorkhorsePlan:
    """Clean, compliant, balanced Cycle 2 plan passing all deterministic & semantic checks."""
    start_min = _parse_minutes(event_input.event_start_time)
    total_mins = max(90, int(round(event_input.event_duration_hours * 60)))

    setup_mins = min(30, max(15, total_mins // 10))
    welcome_mins = min(25, max(15, total_mins // 10))
    break_mins = min(30, max(15, total_mins // 10))
    cleanup_mins = min(30, max(15, total_mins // 10))
    core_total = max(30, total_mins - setup_mins - welcome_mins - break_mins - cleanup_mins)
    part1_mins = core_total // 2
    part2_mins = core_total - part1_mins

    cursor = start_min
    schedule: List[ScheduleItem] = []

    def push_slot(name: str, dur: int, desc: str, res: List[str]) -> None:
        nonlocal cursor
        schedule.append(
            ScheduleItem(
                activity_name=name,
                start_time=_fmt_time(cursor),
                end_time=_fmt_time(cursor + dur),
                duration_minutes=dur,
                description=desc,
                required_resources=res,
            )
        )
        cursor += dur

    push_slot(
        "Setup, AV Check & Guest Registration",
        setup_mins,
        f"Stage setup, microphone/projector check, and registration counter readiness for {event_input.guest_count} guests.",
        ["PA system", "Registration desk", "Directional signage", "Check-in crew"],
    )
    push_slot(
        f"Welcome & Opening Remarks — {event_input.event_name}",
        welcome_mins,
        f"Formal welcome, theme introduction ({event_input.event_theme or event_input.event_type}), and safety briefing.",
        ["Wireless mics", "Stage backdrop", "Event schedule display"],
    )
    push_slot(
        f"Main {event_input.event_type} Program — Part I",
        part1_mins,
        "Primary interactive session / showcase delivered with planned transitions.",
        ["Projector/LED", "Sound console", "Session materials"],
    )
    push_slot(
        "Refreshments, Catering & Networking Break",
        break_mins,
        f"Structured refreshment service ({event_input.food_preferences or 'balanced menu'}) with staggered queue flow.",
        ["Catering counters", "Service staff", "Drinking water stations"],
    )
    push_slot(
        f"Main {event_input.event_type} Program — Part II & Closing",
        part2_mins,
        "Closing keynote, awards/highlights, group photo, and vote of thanks.",
        ["Stage lighting", "Awards/certificates", "Photographer"],
    )
    push_slot(
        "Post-Event Cleanup, Equipment Handover & Teardown",
        cleanup_mins,
        "Systematic teardown of decor, AV pack-up, waste clearance, and venue handover inspection.",
        ["Cleanup crew", "Equipment flight cases", "Waste bags", "Venue checklist"],
    )

    weights = _event_type_weights(event_input.event_type)
    budget_items: List[BudgetItem] = []
    running_total = 0.0
    for idx, (cat, pct, desc) in enumerate(weights):
        if idx == len(weights) - 1:
            amt = round(event_input.total_budget_inr - running_total, 2)
        else:
            amt = round(event_input.total_budget_inr * (pct / 100.0), 2)
            running_total += amt
        actual_pct = round((amt / event_input.total_budget_inr) * 100.0, 2)
        budget_items.append(
            BudgetItem(
                category=cat,
                allocated_amount_inr=amt,
                percentage=actual_pct,
                explanation=f"{desc} (scaled for {event_input.guest_count} guests).",
            )
        )

    checklist = _build_demo_checklist(event_input, include_post_settlement=True)
    return WorkhorsePlan(schedule=schedule, budget_allocation=budget_items, checklist=checklist)


def build_demo_semantic_feedback_cycle1(event_input: EventRequest) -> DevilsAdvocateFeedback:
    return DevilsAdvocateFeedback(
        validation_status="NEEDS_REVISION",
        issues_detected=[
            ValidationIssue(
                id="SEM-001",
                category="Checklist",
                severity="Medium",
                title="Missing post-event vendor settlement task",
                explanation="The After Event checklist lacks final vendor invoice verification and security deposit recovery.",
                recommended_correction="Add a final vendor payment reconciliation and deposit sign-off task to After Event.",
                source="Semantic AI Auditor",
            )
        ],
        summary_explanation=(
            f"[DEMO MODE] Cycle 1 audit found a budget overrun above ₹{event_input.total_budget_inr:,.2f} "
            "and a missing post-event Cleanup & Teardown schedule block."
        ),
        recommended_corrections=[
            "Bring total budget allocation strictly within the INR budget cap while keeping Contingency.",
            "Include a dedicated Cleanup & Teardown block at the end of the schedule.",
            "Add vendor settlement & feedback collection to After Event checklist.",
        ],
        instructions_for_workhorse=[
            "Trim inflated Food & Entertainment line items back to baseline percentages.",
            "Append a Cleanup & Teardown schedule block without exceeding the event window.",
        ],
    )


def build_demo_semantic_feedback_cycle2(event_input: EventRequest) -> DevilsAdvocateFeedback:
    return DevilsAdvocateFeedback(
        validation_status="APPROVED",
        issues_detected=[],
        summary_explanation=(
            f"[DEMO MODE] Cycle 2 plan for '{event_input.event_name}' passed all deterministic "
            f"and semantic checks: total allocation is strictly within ₹{event_input.total_budget_inr:,.2f}, "
            "schedule has zero overlaps with Setup and Cleanup included, and all three checklist phases are complete."
        ),
        recommended_corrections=[],
        instructions_for_workhorse=[],
    )


def _build_demo_checklist(
    event_input: EventRequest, include_post_settlement: bool
) -> List[ChecklistItem]:
    ev_date = event_input.event_date
    items = [
        ChecklistItem(
            id="T-01",
            task_name="Confirm venue booking & floor plan",
            description=f"Finalize seating layout and power outlets for {event_input.guest_count} guests at {event_input.event_location or 'venue'}.",
            priority="High",
            deadline=(ev_date - timedelta(days=10)).isoformat(),
            phase="Before Event",
            status="Pending",
        ),
        ChecklistItem(
            id="T-02",
            task_name="Lock catering menu & headcount",
            description=f"Confirm menu ({event_input.food_preferences or 'standard veg/non-veg'}) and buffer plates.",
            priority="High",
            deadline=(ev_date - timedelta(days=5)).isoformat(),
            phase="Before Event",
            status="Pending",
        ),
        ChecklistItem(
            id="T-03",
            task_name="Verify AV & backup power readiness",
            description="Test microphones, projector, cables, and generator/UPS backup.",
            priority="High",
            deadline=(ev_date - timedelta(days=1)).isoformat(),
            phase="Before Event",
            status="Pending",
        ),
        ChecklistItem(
            id="T-04",
            task_name="Assign volunteer & hospitality roles",
            description="Brief team on check-in desk, stage cues, and emergency exits.",
            priority="Medium",
            deadline=(ev_date - timedelta(days=2)).isoformat(),
            phase="Before Event",
            status="Pending",
        ),
        ChecklistItem(
            id="T-05",
            task_name="Manage guest check-in & badge distribution",
            description="Track attendance and guide guests to seating.",
            priority="High",
            deadline=f"{ev_date.isoformat()} ({event_input.event_start_time})",
            phase="During Event",
            status="Pending",
        ),
        ChecklistItem(
            id="T-06",
            task_name="Coordinate catering service & break timing",
            description="Ensure food counters open on schedule to avoid queue bottlenecks.",
            priority="Medium",
            deadline=ev_date.isoformat(),
            phase="During Event",
            status="Pending",
        ),
        ChecklistItem(
            id="T-07",
            task_name="Monitor schedule transitions & speaker cues",
            description="Give 5-minute time warnings so no session overruns.",
            priority="High",
            deadline=ev_date.isoformat(),
            phase="During Event",
            status="Pending",
        ),
        ChecklistItem(
            id="T-08",
            task_name="Supervise venue cleanup & equipment return",
            description="Confirm all rented AV/decor items are packed and venue is cleared.",
            priority="High",
            deadline=ev_date.isoformat(),
            phase="After Event",
            status="Pending",
        ),
    ]
    if include_post_settlement:
        items.append(
            ChecklistItem(
                id="T-09",
                task_name="Reconcile vendor invoices & collect feedback",
                description="Settle final vendor balances against contingency and send attendee feedback form.",
                priority="Medium",
                deadline=(ev_date + timedelta(days=2)).isoformat(),
                phase="After Event",
                status="Pending",
            )
        )
    return items
