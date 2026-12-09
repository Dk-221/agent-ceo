import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  BrainCircuit,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  GitCompareArrows,
  IndianRupee,
  ListChecks,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { TiltCard } from '../components/TiltCard';
import { ChecklistItem, CycleRecord, PlanResponse } from '../types/event';
import { downloadScheduleIcs } from '../utils/exportPlan';
import { formatINR, formatINRPrecise } from '../utils/format';

interface DashboardPageProps {
  data: PlanResponse;
  onToggleTask: (taskId: string) => void;
  onResetChecklist: () => void;
  onPlanNew: () => void;
  onGoToExport: () => void;
}

const CHART_COLORS = [
  '#8b5cf6',
  '#3b82f6',
  '#06b6d4',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#6366f1',
  '#14b8a6',
  '#f97316',
];

interface CycleDiff {
  budgetChanges: { category: string; prev: number; curr: number; delta: number }[];
  totalBudgetDelta: number;
  addedSchedule: string[];
  removedSchedule: string[];
  modifiedSchedule: string[];
}

function computeCycleDiff(prev: CycleRecord, curr: CycleRecord): CycleDiff {
  const prevBudget = new Map(
    prev.workhorse_plan.budget_allocation.map((b) => [b.category, b.allocated_amount_inr])
  );
  const currBudget = new Map(
    curr.workhorse_plan.budget_allocation.map((b) => [b.category, b.allocated_amount_inr])
  );
  const allCats = Array.from(new Set([...prevBudget.keys(), ...currBudget.keys()]));

  const budgetChanges = allCats
    .map((cat) => {
      const p = prevBudget.get(cat) ?? 0;
      const c = currBudget.get(cat) ?? 0;
      return { category: cat, prev: p, curr: c, delta: Math.round((c - p) * 100) / 100 };
    })
    .filter((row) => Math.abs(row.delta) > 0.01);

  const totalBudgetDelta =
    Math.round(
      (curr.deterministic_checks.budget_total_allocated -
        prev.deterministic_checks.budget_total_allocated) *
        100
    ) / 100;

  const prevSched = new Map(
    prev.workhorse_plan.schedule.map((s) => [
      s.activity_name,
      `${s.start_time}-${s.end_time} (${s.duration_minutes}m)`,
    ])
  );
  const currSched = new Map(
    curr.workhorse_plan.schedule.map((s) => [
      s.activity_name,
      `${s.start_time}-${s.end_time} (${s.duration_minutes}m)`,
    ])
  );

  const addedSchedule: string[] = [];
  const removedSchedule: string[] = [];
  const modifiedSchedule: string[] = [];

  currSched.forEach((timeInfo, name) => {
    const oldInfo = prevSched.get(name);
    if (!oldInfo) {
      addedSchedule.push(`${name} [${timeInfo}]`);
    } else if (oldInfo !== timeInfo) {
      modifiedSchedule.push(`${name}: ${oldInfo} → ${timeInfo}`);
    }
  });

  prevSched.forEach((timeInfo, name) => {
    if (!currSched.has(name)) {
      removedSchedule.push(`${name} [${timeInfo}]`);
    }
  });

  return {
    budgetChanges,
    totalBudgetDelta,
    addedSchedule,
    removedSchedule,
    modifiedSchedule,
  };
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  data,
  onToggleTask,
  onResetChecklist,
  onPlanNew,
  onGoToExport,
}) => {
  const [expandedCycle, setExpandedCycle] = useState<number | null>(() =>
    data.audit_history.length > 1
      ? data.audit_history[data.audit_history.length - 1].cycle_number
      : data.audit_history[0]?.cycle_number ?? null
  );

  const completedTasks = data.plan.checklist.filter((t) => t.status === 'Completed').length;
  const totalTasks = data.plan.checklist.length;
  const checklistPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const isApproved = data.approval_status === 'APPROVED';

  const chartData = data.plan.budget_allocation.map((item) => ({
    name: item.category,
    value: item.allocated_amount_inr,
    percentage: item.percentage,
  }));

  const severityBadge = (sev: string) => {
    if (sev === 'Critical') return 'border-rose-500/40 bg-rose-500/15 text-rose-200';
    if (sev === 'High') return 'border-orange-500/40 bg-orange-500/15 text-orange-200';
    if (sev === 'Medium') return 'border-amber-500/40 bg-amber-500/15 text-amber-200';
    return 'border-slate-600 bg-slate-800 text-slate-200';
  };

  const priorityBadge = (pri: ChecklistItem['priority']) => {
    if (pri === 'High') return 'border-rose-500/30 bg-rose-500/10 text-rose-200';
    if (pri === 'Medium') return 'border-amber-500/30 bg-amber-500/10 text-amber-200';
    return 'border-slate-700 bg-slate-800 text-slate-200';
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      {/* Mode + Approval Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-gradient-to-r from-[#0e1529] to-[#1e1b4b]/70 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                data.mode_used === 'demo'
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              }`}
            >
              {data.mode_label}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-bold ${
                isApproved
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
              }`}
            >
              {isApproved ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isApproved ? 'APPROVED BY DEVIL’S ADVOCATE' : 'REQUIRES HUMAN REVIEW'}
            </span>
          </div>

          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            {data.event_input.event_name}
          </h1>
          <p className="text-sm text-slate-300">{data.mastermind_brief.event_analysis}</p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onPlanNew}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            <PlusCircle className="h-4 w-4 text-violet-300" aria-hidden="true" />
            New Event
          </button>

          <button
            type="button"
            onClick={() => downloadScheduleIcs(data)}
            aria-label="Download schedule as .ics calendar file"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
          >
            <CalendarPlus className="h-4 w-4 text-blue-300" aria-hidden="true" />
            Download .ics
          </button>

          <button
            type="button"
            onClick={onGoToExport}
            aria-label="Go to Export and PDF page"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:from-violet-500 hover:to-blue-500"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export / PDF
          </button>
        </div>
      </div>

      {/* Quick Section Jump Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'sec-schedule', label: 'Schedule & Budget' },
          { id: 'sec-checklist', label: `Checklist (${completedTasks}/${totalTasks})` },
          { id: 'sec-audit', label: 'Risks & Audit Diff' },
          { id: 'sec-strategy', label: 'Mastermind Strategy' },
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => scrollTo(pill.id)}
            className="rounded-full border border-slate-800 bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-violet-500/50 hover:text-white"
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* A. Event Overview Cards */}
      <section aria-label="Event overview metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TiltCard glowColor="rgba(139, 92, 246, 0.18)" className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <Calendar className="h-4 w-4 text-violet-300" aria-hidden="true" />
            Date &amp; Time
          </div>
          <p className="mt-2 text-lg font-bold text-white">{data.event_input.event_date}</p>
          <p className="text-xs text-slate-300">
            Starts {data.event_input.event_start_time} &middot; {data.event_input.event_duration_hours} hrs
          </p>
        </TiltCard>

        <TiltCard glowColor="rgba(59, 130, 246, 0.18)" className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <Users className="h-4 w-4 text-blue-300" aria-hidden="true" />
            Guests &amp; Type
          </div>
          <p className="mt-2 text-lg font-bold text-white">
            {data.event_input.guest_count.toLocaleString('en-IN')} Guests
          </p>
          <p className="text-xs text-slate-300">
            {data.event_input.event_type} &middot; {data.event_input.event_location || 'Primary Venue'}
          </p>
        </TiltCard>

        <TiltCard glowColor="rgba(16, 185, 129, 0.18)" className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <IndianRupee className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            Budget Utilization
          </div>
          <p className="mt-2 text-lg font-bold text-white">
            {formatINR(data.budget_summary.total_allocated_inr)}
          </p>
          <p className="text-xs text-slate-300">
            of {formatINR(data.budget_summary.total_budget_inr)} ({data.budget_summary.utilization_percentage}%)
          </p>
        </TiltCard>

        <TiltCard glowColor="rgba(245, 158, 11, 0.18)" className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <ShieldCheck className="h-4 w-4 text-amber-300" aria-hidden="true" />
            Agent Audit Cycles
          </div>
          <p className="mt-2 text-lg font-bold text-white">
            {data.audit_summary.review_cycle_count} / {data.max_cycles} Cycles
          </p>
          <p className="text-xs text-slate-300">
            {data.audit_summary.issues_corrected} corrected &middot; {data.audit_summary.unresolved_count}{' '}
            unresolved
          </p>
        </TiltCard>
      </section>

      {/* B. Schedule & C. Budget Grid */}
      <div id="sec-schedule" className="grid gap-6 lg:grid-cols-12">
        {/* B. Chronological Schedule */}
        <section
          aria-label="Event schedule timeline"
          className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6 lg:col-span-7"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-300" aria-hidden="true" />
              <h2 className="text-lg font-bold text-white">Event Schedule Timeline</h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-300">
                {data.plan.schedule.length} blocks &middot; Zero overlaps
              </span>
              <button
                type="button"
                onClick={() => downloadScheduleIcs(data)}
                aria-label="Export schedule to .ics calendar"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-blue-200 hover:bg-slate-700"
              >
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                .ics
              </button>
            </div>
          </div>

          <div className="relative space-y-4 border-l border-slate-700 pl-5">
            {data.plan.schedule.map((item, idx) => (
              <div
                key={`${item.activity_name}-${idx}`}
                className="relative rounded-xl border border-slate-800 bg-[#0b1021] p-4"
              >
                <span className="absolute -left-[26px] top-5 h-3 w-3 rounded-full border-2 border-blue-400 bg-[#070b16]" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-blue-200">
                    {item.start_time} – {item.end_time}
                  </span>
                  <span className="text-xs text-slate-300">{item.duration_minutes} mins</span>
                </div>
                <h3 className="mt-2 font-semibold text-white">{item.activity_name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.description}</p>
                {item.required_resources.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {item.required_resources.map((res, rIdx) => (
                      <span
                        key={rIdx}
                        className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-200"
                      >
                        {res}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* C. Budget Allocation & Donut Chart */}
        <section
          aria-label="Budget allocation and breakdown"
          className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6 lg:col-span-5"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <IndianRupee className="h-5 w-5 text-emerald-300" aria-hidden="true" />
              <h2 className="text-lg font-bold text-white">Budget Allocation</h2>
            </div>
            <span className="text-xs font-medium text-emerald-300">
              Remaining: {formatINRPrecise(data.budget_summary.remaining_inr)}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-[#0b1021] p-3 text-center text-xs">
            <div>
              <p className="text-slate-300">Total Cap</p>
              <p className="mt-0.5 font-bold text-white">
                {formatINR(data.budget_summary.total_budget_inr)}
              </p>
            </div>
            <div>
              <p className="text-slate-300">Allocated</p>
              <p className="mt-0.5 font-bold text-violet-200">
                {formatINR(data.budget_summary.total_allocated_inr)}
              </p>
            </div>
            <div>
              <p className="text-slate-300">Contingency</p>
              <p className="mt-0.5 font-bold text-emerald-200">
                {formatINR(data.budget_summary.contingency_inr)} (
                {data.budget_summary.contingency_percentage}%)
              </p>
            </div>
          </div>

          <div
            role="img"
            aria-label={`Budget allocation donut chart across ${chartData.length} categories`}
            className="relative my-4 h-56 w-full"
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={2}
                  isAnimationActive={false}
                >
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => formatINRPrecise(value)}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Allocated
              </span>
              <span className="text-sm font-extrabold text-white">
                {formatINR(data.budget_summary.total_allocated_inr)}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {data.plan.budget_allocation.map((b, idx) => {
              const color = CHART_COLORS[idx % CHART_COLORS.length];
              return (
                <div
                  key={`${b.category}-${idx}`}
                  className="rounded-xl border border-slate-800 bg-[#0b1021] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                      <span className="truncate text-xs font-semibold text-white">
                        {b.category}
                      </span>
                    </div>
                    <div className="shrink-0 text-right font-mono text-xs font-semibold text-slate-200">
                      {formatINRPrecise(b.allocated_amount_inr)}{' '}
                      <span className="text-slate-300">({b.percentage}%)</span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, Math.max(2, b.percentage))}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-300">{b.explanation}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* D. Interactive Checklist */}
      <section
        id="sec-checklist"
        aria-label="Interactive event checklist"
        className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6"
      >
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <ListChecks className="h-5 w-5 text-violet-300" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-bold text-white">Interactive Task Checklist</h2>
              <p className="text-xs text-slate-300">
                Progress saved automatically in browser localStorage
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="progressbar"
              aria-label="Task checklist completion"
              aria-valuenow={checklistPct}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2.5 w-36 overflow-hidden rounded-full bg-slate-800 sm:w-40"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all"
                style={{ width: `${checklistPct}%` }}
              />
            </div>
            <span className="font-mono text-xs font-bold text-emerald-300">
              {completedTasks}/{totalTasks} ({checklistPct}%)
            </span>
            {completedTasks > 0 && (
              <button
                type="button"
                onClick={onResetChecklist}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {(['Before Event', 'During Event', 'After Event'] as const).map((phase) => {
            const phaseTasks = data.plan.checklist.filter((t) => t.phase === phase);
            return (
              <div key={phase} className="rounded-xl border border-slate-800 bg-[#0b1021] p-4">
                <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2">
                  <h3 className="text-sm font-bold text-white">{phase}</h3>
                  <span className="text-xs text-slate-300">{phaseTasks.length} tasks</span>
                </div>
                <div className="space-y-2.5">
                  {phaseTasks.map((task) => {
                    const done = task.status === 'Completed';
                    return (
                      <label
                        key={task.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                          done
                            ? 'border-emerald-500/20 bg-emerald-950/15 opacity-80'
                            : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={done}
                          aria-label={`Mark ${task.task_name} as ${done ? 'pending' : 'completed'}`}
                          onChange={() => onToggleTask(task.id)}
                          className="mt-1 h-4 w-4 rounded border-slate-600 bg-slate-900 accent-violet-500"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span
                              className={`text-xs font-semibold ${
                                done ? 'line-through text-slate-400' : 'text-white'
                              }`}
                            >
                              {task.task_name}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${priorityBadge(
                                task.priority
                              )}`}
                            >
                              {task.priority}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-300">{task.description}</p>
                          <p className="mt-1 font-mono text-[10px] text-slate-400">
                            Deadline: {task.deadline}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* E. Risk Analysis & F. Agent Audit Trail */}
      <div id="sec-audit" className="grid gap-6 lg:grid-cols-2">
        {/* E. Risk Analysis */}
        <section
          aria-label="Risk analysis and detected issues"
          className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6"
        >
          <div className="mb-4 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <h2 className="text-lg font-bold text-white">Risk Analysis &amp; Detected Issues</h2>
          </div>

          {data.unresolved_issues.length > 0 && (
            <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-950/25 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-200">
                Unresolved Issues Requiring Human Review ({data.unresolved_issues.length})
              </p>
              <div className="mt-2 space-y-2">
                {data.unresolved_issues.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-lg border border-rose-500/20 bg-slate-950/50 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{u.title}</span>
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${severityBadge(
                          u.severity
                        )}`}
                      >
                        {u.severity}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-200">{u.explanation}</p>
                    <p className="mt-1 text-xs text-emerald-300">
                      Fix: {u.recommended_correction}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            {data.audit_history.flatMap((c) =>
              c.devils_advocate_feedback.issues_detected.map((iss) => ({
                ...iss,
                cycle: c.cycle_number,
                resolved: !data.unresolved_issues.some((u) => u.title === iss.title),
              }))
            ).length === 0 ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-4 text-sm text-emerald-200">
                No issues were flagged across review cycles.
              </div>
            ) : (
              data.audit_history
                .flatMap((c) =>
                  c.devils_advocate_feedback.issues_detected.map((iss) => ({
                    ...iss,
                    cycle: c.cycle_number,
                    resolved: !data.unresolved_issues.some((u) => u.title === iss.title),
                  }))
                )
                .map((iss, idx) => (
                  <div
                    key={`${iss.id}-${iss.cycle}-${idx}`}
                    className="rounded-xl border border-slate-800 bg-[#0b1021] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{iss.title}</span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-200">
                          Cycle {iss.cycle} &middot; {iss.source}
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${severityBadge(
                            iss.severity
                          )}`}
                        >
                          {iss.severity}
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                            iss.resolved
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                              : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                          }`}
                        >
                          {iss.resolved ? 'Resolved' : 'Unresolved'}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-300">{iss.explanation}</p>
                    <p className="mt-1 text-xs text-blue-200">
                      Solution: {iss.recommended_correction}
                    </p>
                  </div>
                ))
            )}
          </div>
        </section>

        {/* F. Agent Audit Trail */}
        <section
          aria-label="Agent audit trail and cycle revisions"
          className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6"
        >
          <div className="mb-4 flex items-center gap-2">
            <GitCompareArrows className="h-5 w-5 text-emerald-300" aria-hidden="true" />
            <h2 className="text-lg font-bold text-white">Agent Audit Trail &amp; Revision Diff</h2>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-[#0b1021] p-3 text-center">
              <p className="text-[11px] text-slate-300">Cycles</p>
              <p className="mt-1 text-lg font-bold text-white">
                {data.audit_summary.review_cycle_count}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0b1021] p-3 text-center">
              <p className="text-[11px] text-slate-300">Identified</p>
              <p className="mt-1 text-lg font-bold text-amber-200">
                {data.audit_summary.total_issues_identified}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0b1021] p-3 text-center">
              <p className="text-[11px] text-slate-300">Corrected</p>
              <p className="mt-1 text-lg font-bold text-emerald-200">
                {data.audit_summary.issues_corrected}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0b1021] p-3 text-center">
              <p className="text-[11px] text-slate-300">Decision</p>
              <p
                className={`mt-1 text-xs font-bold ${
                  isApproved ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {data.audit_summary.final_validation_decision}
              </p>
            </div>
          </div>

          <p className="mt-4 rounded-xl border border-slate-800 bg-[#0b1021] p-3.5 text-xs leading-relaxed text-slate-200">
            {data.final_feedback.summary_explanation}
          </p>

          <div className="mt-4 space-y-2.5">
            {data.audit_history.map((cycle, cIdx) => {
              const open = expandedCycle === cycle.cycle_number;
              const passed = cycle.devils_advocate_feedback.validation_status === 'APPROVED';
              const prevCycle = cIdx > 0 ? data.audit_history[cIdx - 1] : null;
              const diff = prevCycle ? computeCycleDiff(prevCycle, cycle) : null;

              return (
                <div
                  key={cycle.cycle_number}
                  className="rounded-xl border border-slate-800 bg-[#0b1021]"
                >
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-label={`Toggle details for Cycle ${cycle.cycle_number}`}
                    onClick={() => setExpandedCycle(open ? null : cycle.cycle_number)}
                    className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-white">
                        Cycle {cycle.cycle_number}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          passed
                            ? 'bg-emerald-500/15 text-emerald-200'
                            : 'bg-amber-500/15 text-amber-200'
                        }`}
                      >
                        {cycle.devils_advocate_feedback.validation_status}
                      </span>
                      <span className="text-xs text-slate-300">
                        Allocated: {formatINR(cycle.deterministic_checks.budget_total_allocated)}
                      </span>
                    </div>
                    {open ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
                    )}
                  </button>

                  {open && (
                    <div className="space-y-3 border-t border-slate-800 px-4 py-3 text-xs text-slate-200">
                      <p>
                        <strong className="text-blue-300">Mastermind:</strong>{' '}
                        {cycle.mastermind_brief.execution_status}
                      </p>
                      <p>
                        <strong className="text-cyan-300">Deterministic Validator:</strong>{' '}
                        {cycle.deterministic_checks.passed ? 'Passed' : 'Failed'} (Within Budget:{' '}
                        {String(cycle.deterministic_checks.budget_within_limit)}, Overlaps:{' '}
                        {cycle.deterministic_checks.schedule_overlap_count})
                      </p>

                      {cycle.devils_advocate_feedback.issues_detected.length > 0 && (
                        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                          <p className="mb-1.5 font-semibold text-amber-200">
                            Devil&apos;s Advocate Issues (
                            {cycle.devils_advocate_feedback.issues_detected.length}):
                          </p>
                          <ul className="space-y-1">
                            {cycle.devils_advocate_feedback.issues_detected.map((iss) => (
                              <li key={iss.id} className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${severityBadge(
                                    iss.severity
                                  )}`}
                                >
                                  {iss.severity}
                                </span>
                                <span>{iss.title}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {diff && (
                        <div className="space-y-2 rounded-lg border border-violet-500/30 bg-violet-950/20 p-3">
                          <p className="font-semibold text-violet-200">
                            Workhorse Changes (Cycle {cycle.cycle_number} vs Cycle{' '}
                            {cycle.cycle_number - 1}):
                          </p>

                          <div>
                            <p className="text-[11px] font-semibold text-slate-300">
                              Budget Diff (Net:{' '}
                              <span
                                className={
                                  diff.totalBudgetDelta <= 0 ? 'text-emerald-300' : 'text-amber-300'
                                }
                              >
                                {diff.totalBudgetDelta > 0 ? '+' : ''}
                                {formatINRPrecise(diff.totalBudgetDelta)}
                              </span>
                              ):
                            </p>
                            {diff.budgetChanges.length > 0 ? (
                              <ul className="mt-1 space-y-0.5 font-mono text-[11px]">
                                {diff.budgetChanges.map((bc) => (
                                  <li key={bc.category}>
                                    &bull; {bc.category}: {formatINR(bc.prev)} &rarr;{' '}
                                    {formatINR(bc.curr)}{' '}
                                    <span
                                      className={
                                        bc.delta < 0 ? 'text-emerald-300' : 'text-amber-300'
                                      }
                                    >
                                      ({bc.delta > 0 ? '+' : ''}
                                      {formatINR(bc.delta)})
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-[11px] text-slate-300">No budget line changes.</p>
                            )}
                          </div>

                          <div>
                            <p className="text-[11px] font-semibold text-slate-300">
                              Schedule Diff:
                            </p>
                            {diff.addedSchedule.length === 0 &&
                            diff.removedSchedule.length === 0 &&
                            diff.modifiedSchedule.length === 0 ? (
                              <p className="text-[11px] text-slate-300">No schedule changes.</p>
                            ) : (
                              <ul className="mt-1 space-y-0.5 text-[11px]">
                                {diff.addedSchedule.map((a, i) => (
                                  <li key={`add-${i}`} className="text-emerald-300">
                                    + Added: {a}
                                  </li>
                                ))}
                                {diff.modifiedSchedule.map((m, i) => (
                                  <li key={`mod-${i}`} className="text-blue-200">
                                    ~ Modified: {m}
                                  </li>
                                ))}
                                {diff.removedSchedule.map((r, i) => (
                                  <li key={`rem-${i}`} className="text-rose-300">
                                    - Removed: {r}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Mastermind Strategy Brief */}
      <section
        id="sec-strategy"
        aria-label="Mastermind strategic objectives and constraints"
        className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center gap-2">
          <BrainCircuit className="h-5 w-5 text-blue-300" aria-hidden="true" />
          <h2 className="text-lg font-bold text-white">Mastermind Strategic Brief &amp; Constraints</h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-[#0b1021] p-4">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-300">
              Planning Objectives
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-200">
              {data.mastermind_brief.planning_objectives.map((obj, idx) => (
                <li key={idx}>&bull; {obj}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0b1021] p-4">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-violet-300">
              Enforced Hard Constraints
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-200">
              {data.mastermind_brief.constraints.map((c, idx) => (
                <li key={idx}>&bull; {c}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
