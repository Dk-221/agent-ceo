import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  ClipboardList,
  Clock,
  Loader2,
  ShieldAlert,
  Terminal,
  Zap,
} from 'lucide-react';
import { TiltCard } from '../components/TiltCard';
import { ExecutionEvent, ExecutionMode, PlanResponse } from '../types/event';

interface LiveAgentsPageProps {
  events: ExecutionEvent[];
  isRunning: boolean;
  activePlan: PlanResponse | null;
  error: string | null;
  runStartedAt: number | null;
  requestedMode: ExecutionMode;
  timeoutThresholdSeconds: number;
  onSwitchToDemoMode: () => void;
  onGoToDashboard: () => void;
  onBackToForm: () => void;
}

function computeAgentElapsedSeconds(
  events: ExecutionEvent[],
  agent: ExecutionEvent['agent'],
  nowMs: number,
  isRunning: boolean
): string {
  const agentEvents = events.filter((e) => e.agent === agent);
  if (agentEvents.length === 0) return '0.0s';

  let totalMs = 0;
  let activeStartMs: number | null = null;

  for (const ev of agentEvents) {
    const ts = Date.parse(ev.timestamp);
    if (Number.isNaN(ts)) continue;
    if (ev.status === 'in_progress' || ev.status === 'started') {
      if (activeStartMs === null) activeStartMs = ts;
    } else if (ev.status === 'completed' || ev.status === 'warning' || ev.status === 'failed') {
      if (activeStartMs !== null) {
        totalMs += Math.max(0, ts - activeStartMs);
        activeStartMs = null;
      }
    }
  }

  if (activeStartMs !== null && isRunning) {
    totalMs += Math.max(0, nowMs - activeStartMs);
  }

  return `${(totalMs / 1000).toFixed(1)}s`;
}

export const LiveAgentsPage: React.FC<LiveAgentsPageProps> = ({
  events,
  isRunning,
  activePlan,
  error,
  runStartedAt,
  requestedMode,
  timeoutThresholdSeconds,
  onSwitchToDemoMode,
  onGoToDashboard,
  onBackToForm,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const latestByAgent = (agent: ExecutionEvent['agent']) => {
    const matches = events.filter((e) => e.agent === agent);
    return matches.length ? matches[matches.length - 1] : null;
  };

  const mastermindEv = latestByAgent('MASTERMIND');
  const workhorseEv = latestByAgent('WORKHORSE');
  const validatorEv = latestByAgent('VALIDATOR');
  const daEv = latestByAgent('DEVILS_ADVOCATE');

  const currentCycle = events.length > 0 ? Math.max(...events.map((e) => e.cycle)) : 1;

  const totalElapsedSec = runStartedAt ? Math.max(0, (nowMs - runStartedAt) / 1000) : 0;
  const latestEventMs =
    events.length > 0 ? Date.parse(events[events.length - 1].timestamp) : runStartedAt;
  const cycleElapsedSec = latestEventMs ? Math.max(0, (nowMs - latestEventMs) / 1000) : 0;

  const isDemoMode = activePlan
    ? activePlan.mode_used === 'demo'
    : requestedMode === 'demo' || events.some((e) => e.message.includes('DEMO MODE'));

  const showDemoFallback =
    !isDemoMode &&
    ((isRunning &&
      (cycleElapsedSec >= Math.min(20, timeoutThresholdSeconds) ||
        totalElapsedSec >= timeoutThresholdSeconds)) ||
      Boolean(error));

  const statusBadge = (ev: ExecutionEvent | null) => {
    if (!ev) {
      return (
        <span className="whitespace-nowrap rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
          Waiting
        </span>
      );
    }
    if (ev.status === 'in_progress' || ev.status === 'started') {
      return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
          Cycle {ev.cycle} &middot; Active
        </span>
      );
    }
    if (ev.status === 'warning' || ev.status === 'failed') {
      return (
        <span className="whitespace-nowrap rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
          Cycle {ev.cycle} &middot; Flagged
        </span>
      );
    }
    return (
      <span className="whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
        Cycle {ev.cycle} &middot; Done
      </span>
    );
  };

  const mastermindElapsed = computeAgentElapsedSeconds(events, 'MASTERMIND', nowMs, isRunning);
  const workhorseElapsed = computeAgentElapsedSeconds(events, 'WORKHORSE', nowMs, isRunning);
  const daElapsed = computeAgentElapsedSeconds(events, 'DEVILS_ADVOCATE', nowMs, isRunning);

  const pipelineSteps = [
    { label: '1. Mastermind', ev: mastermindEv },
    { label: '2. Workhorse', ev: workhorseEv },
    { label: '3. Python Validator', ev: validatorEv },
    { label: '4. Devil’s Advocate', ev: daEv },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header & Mode Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">Live Agent Orchestration</h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                isDemoMode
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-800'
              }`}
            >
              {isDemoMode ? 'DEMO MODE (Deterministic Simulation)' : 'LIVE GEMINI AI'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Real-time SSE stream from FastAPI orchestrator &middot; Cycle {currentCycle} of 3
            {isRunning ? ` · Total elapsed: ${totalElapsedSec.toFixed(1)}s` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {showDemoFallback && (
            <button
              type="button"
              onClick={onSwitchToDemoMode}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 transition hover:bg-amber-100"
            >
              <Zap className="h-4 w-4" aria-hidden="true" />
              Switch to Demo Mode
            </button>
          )}
          {activePlan && !isRunning && (
            <button
              type="button"
              onClick={onGoToDashboard}
              className="btn-shimmer inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-600"
            >
              Open Event Dashboard
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          {error && (
            <button
              type="button"
              onClick={onBackToForm}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Back to Form
            </button>
          )}
        </div>
      </div>

      {/* Pipeline Stepper */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {pipelineSteps.map((step) => {
          const active = step.ev?.status === 'in_progress' || step.ev?.status === 'started';
          const done = step.ev?.status === 'completed';
          const warn = step.ev?.status === 'warning' || step.ev?.status === 'failed';
          return (
            <div
              key={step.label}
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold shadow-xs ${
                active
                  ? 'border-blue-300 bg-blue-50 text-blue-800'
                  : done
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : warn
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-500'
              }`}
            >
              <span>{step.label}</span>
              {active ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : done ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : warn ? (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <span className="h-2 w-2 rounded-full bg-slate-300" />
              )}
            </div>
          );
        })}
      </div>

      {showDemoFallback && isRunning && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
            <span>
              Cycle {currentCycle} is taking longer than expected ({cycleElapsedSec.toFixed(0)}s).
              You can wait for Gemini or switch immediately to Demo Mode.
            </span>
          </div>
          <button
            type="button"
            onClick={onSwitchToDemoMode}
            className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-500"
          >
            Switch to Demo Mode
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <p className="font-semibold">Orchestration Stopped</p>
              <p className="text-rose-700">{error}</p>
            </div>
          </div>
          {!isDemoMode && (
            <button
              type="button"
              onClick={onSwitchToDemoMode}
              className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-500"
            >
              Switch to Demo Mode
            </button>
          )}
        </div>
      )}

      {/* Three Individual Agent Cards */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* MASTERMIND */}
        <TiltCard
          glowColor="rgba(37, 99, 235, 0.08)"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <BrainCircuit className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-slate-900">MASTERMIND</h2>
                <p className="text-xs text-slate-600">
                  Strategist &middot;{' '}
                  <span className="font-mono font-semibold text-blue-700" aria-label="Mastermind elapsed time">
                    {mastermindElapsed}
                  </span>
                </p>
              </div>
            </div>
            {statusBadge(mastermindEv)}
          </div>

          <div className="mt-5 space-y-3 text-sm">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Current Task
              </p>
              <p className="mt-1 font-medium text-slate-900">
                {mastermindEv?.phase || 'Awaiting orchestration start'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Delegation Activity
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {activePlan?.mastermind_brief.execution_status ||
                  mastermindEv?.message ||
                  'Will analyze constraints and delegate deliverables.'}
              </p>
              {activePlan?.mastermind_brief.revision_directives &&
                activePlan.mastermind_brief.revision_directives.length > 0 && (
                  <ul className="mt-2 space-y-1 border-t border-slate-200 pt-2 text-xs text-blue-800">
                    {activePlan.mastermind_brief.revision_directives.map((dir, i) => (
                      <li key={i}>&rarr; {dir}</li>
                    ))}
                  </ul>
                )}
            </div>
          </div>
        </TiltCard>

        {/* WORKHORSE */}
        <TiltCard
          glowColor="rgba(79, 70, 229, 0.08)"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                <ClipboardList className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-slate-900">WORKHORSE</h2>
                <p className="text-xs text-slate-600">
                  Executor &middot;{' '}
                  <span className="font-mono font-semibold text-indigo-700" aria-label="Workhorse elapsed time">
                    {workhorseElapsed}
                  </span>
                </p>
              </div>
            </div>
            {statusBadge(workhorseEv)}
          </div>

          <div className="mt-5 space-y-3 text-sm">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Latest Execution Update
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {workhorseEv?.message || 'Waiting for Mastermind delegation...'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                {
                  label: 'Schedule',
                  val: activePlan
                    ? `${activePlan.plan.schedule.length} slots`
                    : workhorseEv?.status === 'completed'
                    ? 'Ready'
                    : 'Pending',
                },
                {
                  label: 'Budget',
                  val: activePlan
                    ? `${activePlan.plan.budget_allocation.length} cats`
                    : workhorseEv?.status === 'completed'
                    ? 'Ready'
                    : 'Pending',
                },
                {
                  label: 'Checklist',
                  val: activePlan
                    ? `${activePlan.plan.checklist.length} tasks`
                    : workhorseEv?.status === 'completed'
                    ? 'Ready'
                    : 'Pending',
                },
              ].map((d) => (
                <div
                  key={d.label}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                >
                  <p className="text-[10px] font-semibold uppercase text-slate-500">{d.label}</p>
                  <p className="mt-1 text-xs font-bold text-indigo-700">{d.val}</p>
                </div>
              ))}
            </div>
          </div>
        </TiltCard>

        {/* DEVIL'S ADVOCATE */}
        <TiltCard
          glowColor="rgba(217, 119, 6, 0.08)"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-bold text-slate-900">DEVIL&apos;S ADVOCATE</h2>
                <p className="text-xs text-slate-600">
                  Auditor &middot;{' '}
                  <span
                    className="font-mono font-semibold text-amber-700"
                    aria-label="Devil's Advocate elapsed time"
                  >
                    {daElapsed}
                  </span>
                </p>
              </div>
            </div>
            {statusBadge(daEv)}
          </div>

          <div className="mt-5 space-y-3 text-sm">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Validation Activity
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {daEv?.message || validatorEv?.message || 'Waiting for Workhorse deliverables...'}
              </p>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
              <span className="text-xs font-medium text-slate-600">Audit Decision</span>
              {activePlan ? (
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold ${
                    activePlan.approval_status === 'APPROVED'
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                  }`}
                >
                  {activePlan.approval_status === 'APPROVED' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {activePlan.approval_status}
                </span>
              ) : (
                <span className="text-xs text-slate-500">Pending</span>
              )}
            </div>
          </div>
        </TiltCard>
      </div>

      {/* Execution Timeline */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="h-5 w-5 text-indigo-700" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">Backend Execution Timeline</h2>
          </div>
          <span className="text-xs font-medium text-slate-500">{events.length} events logged</span>
        </div>

        <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
          {events.map((ev, idx) => {
            const color =
              ev.agent === 'MASTERMIND'
                ? 'text-blue-700 border-blue-200 bg-blue-50'
                : ev.agent === 'WORKHORSE'
                ? 'text-indigo-700 border-indigo-200 bg-indigo-50'
                : ev.agent === 'DEVILS_ADVOCATE'
                ? 'text-amber-800 border-amber-200 bg-amber-50'
                : ev.agent === 'VALIDATOR'
                ? 'text-cyan-800 border-cyan-200 bg-cyan-50'
                : 'text-slate-700 border-slate-200 bg-slate-100';

            return (
              <div
                key={`${ev.timestamp}-${idx}`}
                className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${color}`}
                  >
                    {ev.agent}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-900">{ev.phase}</span>
                      <span className="text-[11px] text-slate-500">Cycle {ev.cycle}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">{ev.message}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-slate-500">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {new Date(ev.timestamp).toLocaleTimeString()}
                </div>
              </div>
            );
          })}
          {events.length === 0 && (
            <p className="text-sm text-slate-600">Connecting to orchestrator stream&hellip;</p>
          )}
        </div>
      </div>
    </div>
  );
};
