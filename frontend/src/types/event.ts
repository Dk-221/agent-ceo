export type EventType =
  | 'College Fest'
  | 'Workshop'
  | 'Conference'
  | 'Birthday Party'
  | 'Wedding'
  | 'Corporate Event'
  | 'Custom';

export type ExecutionMode = 'auto' | 'live' | 'demo';

export interface EventRequest {
  event_name: string;
  event_type: EventType;
  event_date: string;
  event_start_time: string;
  event_duration_hours: number;
  total_budget_inr: number;
  guest_count: number;
  event_location?: string;
  additional_requirements?: string;
  special_instructions?: string;
  food_preferences?: string;
  event_theme?: string;
  mode: ExecutionMode;
}

export interface TaskAssignment {
  agent: string;
  responsibility: string;
  deliverable: string;
  constraints: string[];
}

export interface MastermindBrief {
  event_analysis: string;
  planning_objectives: string[];
  task_assignments: TaskAssignment[];
  constraints: string[];
  execution_status: string;
  revision_directives: string[];
}

export interface ScheduleItem {
  activity_name: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  description: string;
  required_resources: string[];
}

export interface BudgetItem {
  category: string;
  allocated_amount_inr: number;
  percentage: number;
  explanation: string;
}

export interface ChecklistItem {
  id: string;
  task_name: string;
  description: string;
  priority: 'High' | 'Medium' | 'Low';
  deadline: string;
  phase: 'Before Event' | 'During Event' | 'After Event';
  status: 'Pending' | 'In Progress' | 'Completed';
}

export interface WorkhorsePlan {
  schedule: ScheduleItem[];
  budget_allocation: BudgetItem[];
  checklist: ChecklistItem[];
}

export interface ValidationIssue {
  id: string;
  category: 'Budget' | 'Schedule' | 'Checklist' | 'Overall';
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  title: string;
  explanation: string;
  recommended_correction: string;
  source: 'Deterministic Validator' | 'Semantic AI Auditor';
}

export interface DevilsAdvocateFeedback {
  validation_status: 'APPROVED' | 'NEEDS_REVISION';
  issues_detected: ValidationIssue[];
  summary_explanation: string;
  recommended_corrections: string[];
  instructions_for_workhorse: string[];
}

export interface DeterministicCheckResult {
  passed: boolean;
  budget_total_allocated: number;
  budget_limit: number;
  budget_within_limit: boolean;
  schedule_overlap_count: number;
  total_schedule_minutes: number;
  expected_duration_minutes: number;
  missing_fields: string[];
  issues: ValidationIssue[];
}

export interface BudgetSummary {
  total_budget_inr: number;
  total_allocated_inr: number;
  remaining_inr: number;
  contingency_inr: number;
  contingency_percentage: number;
  utilization_percentage: number;
}

export interface ExecutionEvent {
  timestamp: string;
  agent: 'MASTERMIND' | 'WORKHORSE' | 'DEVILS_ADVOCATE' | 'VALIDATOR' | 'ORCHESTRATOR';
  phase: string;
  status: 'started' | 'in_progress' | 'completed' | 'warning' | 'failed';
  message: string;
  cycle: number;
}

export interface CycleRecord {
  cycle_number: number;
  mastermind_brief: MastermindBrief;
  workhorse_plan: WorkhorsePlan;
  deterministic_checks: DeterministicCheckResult;
  devils_advocate_feedback: DevilsAdvocateFeedback;
}

export interface AuditSummary {
  review_cycle_count: number;
  total_issues_identified: number;
  issues_corrected: number;
  unresolved_count: number;
  final_validation_decision: 'APPROVED' | 'REQUIRES_HUMAN_REVIEW';
}

export interface PlanResponse {
  plan_id: string;
  mode_used: 'live' | 'demo';
  mode_label: string;
  event_input: EventRequest;
  approval_status: 'APPROVED' | 'REQUIRES_HUMAN_REVIEW';
  review_cycles_completed: number;
  max_cycles: number;
  mastermind_brief: MastermindBrief;
  plan: WorkhorsePlan;
  budget_summary: BudgetSummary;
  final_feedback: DevilsAdvocateFeedback;
  unresolved_issues: ValidationIssue[];
  audit_history: CycleRecord[];
  execution_timeline: ExecutionEvent[];
  audit_summary: AuditSummary;
  created_at: string;
}

export interface HealthStatus {
  status: string;
  service: string;
  live_ai_available: boolean;
  default_mode: 'live' | 'demo';
  gemini_model: string;
  timeout_seconds?: number;
}
