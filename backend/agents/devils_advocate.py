from typing import List

from agents.base import call_gemini_structured
from config import Settings
from prompts.loader import load_prompt
from schemas import (
    DeterministicCheckResult,
    DevilsAdvocateFeedback,
    EventRequest,
    MastermindBrief,
    ValidationIssue,
    WorkhorsePlan,
)
from security import format_untrusted_event_brief


class DevilsAdvocateAgent:
    """Independent Critic and Validator Agent."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    @property
    def system_prompt(self) -> str:
        return load_prompt("devils_advocate")

    async def audit_plan(
        self,
        event_input: EventRequest,
        brief: MastermindBrief,
        plan: WorkhorsePlan,
        deterministic_result: DeterministicCheckResult,
        cycle: int,
    ) -> DevilsAdvocateFeedback:
        brief_block = format_untrusted_event_brief(event_input)
        user_prompt = f"""Perform a rigorous Cycle {cycle} audit of Workhorse's event plan.

{brief_block}

Mastermind Constraints & Objectives:
{brief.model_dump_json(indent=2)}

Deterministic Python Validator Findings (Objective Facts):
{deterministic_result.model_dump_json(indent=2)}

Workhorse Plan Under Review:
{plan.model_dump_json(indent=2)}

Instructions:
- Incorporate any deterministic validator issues if present, and add your own semantic, financial, logistical, and risk findings.
- Note: Deterministic validator issues already have source="Deterministic Validator". Your semantic findings should have source="Semantic AI Auditor" and IDs like "SEM-001".
- If deterministic_result.passed is false OR you find Critical/High semantic issues, validation_status MUST be "NEEDS_REVISION".
- Only return "APPROVED" if deterministic_result.passed is true AND no Critical/High semantic issues remain."""

        ai_feedback = await call_gemini_structured(
            settings=self.settings,
            system_prompt=self.system_prompt,
            user_prompt=user_prompt,
            response_model=DevilsAdvocateFeedback,
            temperature=0.2,
        )

        return merge_deterministic_and_semantic_feedback(deterministic_result, ai_feedback)


def merge_deterministic_and_semantic_feedback(
    deterministic_result: DeterministicCheckResult,
    semantic_feedback: DevilsAdvocateFeedback,
) -> DevilsAdvocateFeedback:
    """Guarantee deterministic math/structural failures are never suppressed by LLM output."""
    merged_issues: List[ValidationIssue] = list(deterministic_result.issues)
    existing_titles = {issue.title.lower() for issue in merged_issues}

    for sem_issue in semantic_feedback.issues_detected:
        if sem_issue.title.lower() not in existing_titles:
            sem_issue.source = "Semantic AI Auditor"
            merged_issues.append(sem_issue)

    has_blocking = any(
        issue.severity in ("Critical", "High") for issue in merged_issues
    ) or (not deterministic_result.passed)

    final_status = (
        "NEEDS_REVISION"
        if has_blocking or semantic_feedback.validation_status == "NEEDS_REVISION"
        else "APPROVED"
    )

    corrections = list(semantic_feedback.recommended_corrections)
    instructions = list(semantic_feedback.instructions_for_workhorse)
    for det_issue in deterministic_result.issues:
        if det_issue.recommended_correction not in corrections:
            corrections.append(det_issue.recommended_correction)
        if det_issue.recommended_correction not in instructions:
            instructions.append(f"[{det_issue.category}] {det_issue.recommended_correction}")

    summary = semantic_feedback.summary_explanation
    if not deterministic_result.passed and "deterministic" not in summary.lower():
        summary = (
            f"Deterministic validation flagged {len(deterministic_result.issues)} objective issue(s). "
            + summary
        )

    return DevilsAdvocateFeedback(
        validation_status=final_status,
        issues_detected=merged_issues,
        summary_explanation=summary,
        recommended_corrections=corrections,
        instructions_for_workhorse=instructions,
    )
