from agents.base import call_gemini_structured
from config import Settings
from prompts.loader import load_prompt
from schemas import DevilsAdvocateFeedback, EventRequest, MastermindBrief, WorkhorsePlan
from security import format_untrusted_event_brief


class MastermindAgent:
    """Strategic Planner and Orchestrator Agent."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    @property
    def system_prompt(self) -> str:
        return load_prompt("mastermind")

    async def analyze_and_delegate(self, event_input: EventRequest) -> MastermindBrief:
        brief_block = format_untrusted_event_brief(event_input)
        user_prompt = f"""Analyze this event request and produce the strategic brief and delegation assignments for Cycle 1.

{brief_block}

Requirements:
1. Provide a concise executive event_analysis considering Indian INR pricing realism, guest count ({event_input.guest_count}), and {event_input.event_duration_hours}h duration starting at {event_input.event_start_time}.
2. List 4-6 clear planning_objectives.
3. Provide task_assignments for Workhorse (Schedule, Budget, Checklist) and Devil's Advocate (Audit).
4. Establish strict hard constraints (total allocated <= ₹{event_input.total_budget_inr:,.2f}, include 5-10% Contingency, zero schedule overlaps, include Setup and Cleanup blocks, cover Before/During/After Event checklist phases).
5. Set execution_status to "Delegated initial planning tasks to Workhorse"."""

        return await call_gemini_structured(
            settings=self.settings,
            system_prompt=self.system_prompt,
            user_prompt=user_prompt,
            response_model=MastermindBrief,
            temperature=0.3,
        )

    async def coordinate_revision(
        self,
        event_input: EventRequest,
        previous_brief: MastermindBrief,
        current_plan: WorkhorsePlan,
        feedback: DevilsAdvocateFeedback,
        cycle: int,
    ) -> MastermindBrief:
        brief_block = format_untrusted_event_brief(event_input)
        user_prompt = f"""Devil's Advocate rejected the Cycle {cycle - 1} plan. Interpret the issues and produce updated revision directives for Workhorse for Cycle {cycle}.

{brief_block}

Previous Brief:
{previous_brief.model_dump_json(indent=2)}

Devil's Advocate Feedback:
{feedback.model_dump_json(indent=2)}

Current Plan Summary:
- Schedule items: {len(current_plan.schedule)}
- Budget total INR: {sum(b.allocated_amount_inr for b in current_plan.budget_allocation):.2f} / {event_input.total_budget_inr:.2f}
- Checklist items: {len(current_plan.checklist)}

Produce an updated MastermindBrief with concrete, step-by-step revision_directives so Workhorse resolves every detected issue and set execution_status to "Delegated Cycle {cycle} revisions to Workhorse"."""

        return await call_gemini_structured(
            settings=self.settings,
            system_prompt=self.system_prompt,
            user_prompt=user_prompt,
            response_model=MastermindBrief,
            temperature=0.25,
        )
