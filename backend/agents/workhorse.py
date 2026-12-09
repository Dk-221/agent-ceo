from agents.base import call_gemini_structured
from config import Settings
from prompts.loader import load_prompt
from schemas import DevilsAdvocateFeedback, EventRequest, MastermindBrief, WorkhorsePlan
from security import format_untrusted_event_brief


class WorkhorseAgent:
    """Execution and Planning Agent."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    @property
    def system_prompt(self) -> str:
        return load_prompt("workhorse")

    async def generate_plan(
        self, event_input: EventRequest, brief: MastermindBrief
    ) -> WorkhorsePlan:
        brief_block = format_untrusted_event_brief(event_input)
        user_prompt = f"""Execute Mastermind's strategic brief and generate the complete Cycle 1 event plan.

{brief_block}

Mastermind Brief:
{brief.model_dump_json(indent=2)}

Ensure strict math accuracy:
- Sum of allocated_amount_inr <= {event_input.total_budget_inr:.2f} INR
- All schedule times in HH:MM 24-hour format with zero overlaps
- Checklist covers Before Event, During Event, and After Event."""

        return await call_gemini_structured(
            settings=self.settings,
            system_prompt=self.system_prompt,
            user_prompt=user_prompt,
            response_model=WorkhorsePlan,
            temperature=0.35,
        )

    async def revise_plan(
        self,
        event_input: EventRequest,
        brief: MastermindBrief,
        previous_plan: WorkhorsePlan,
        feedback: DevilsAdvocateFeedback,
        cycle: int,
    ) -> WorkhorsePlan:
        brief_block = format_untrusted_event_brief(event_input)
        user_prompt = f"""Revise the event plan for Cycle {cycle} to fix EVERY issue flagged by Devil's Advocate and Mastermind.

{brief_block}

Mastermind Revision Directives:
{brief.model_dump_json(indent=2)}

Devil's Advocate Feedback & Required Corrections:
{feedback.model_dump_json(indent=2)}

Previous Plan to Revise:
{previous_plan.model_dump_json(indent=2)}

CRITICAL CHECKS BEFORE OUTPUTTING:
- Total allocated_amount_inr MUST be <= {event_input.total_budget_inr:.2f} INR.
- Every item's percentage MUST equal (allocated_amount_inr / {event_input.total_budget_inr:.2f}) * 100.
- Include Contingency > 0.
- Zero schedule overlaps; duration_minutes must match end_time - start_time.
- Keep all strong parts of the previous plan while thoroughly fixing all flagged issues."""

        return await call_gemini_structured(
            settings=self.settings,
            system_prompt=self.system_prompt,
            user_prompt=user_prompt,
            response_model=WorkhorsePlan,
            temperature=0.25,
        )
