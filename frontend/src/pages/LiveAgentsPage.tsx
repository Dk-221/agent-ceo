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
        <span className="whitespace-nowrap rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
          Waiting
        </span>
      );
    }
    if (ev.status === 'in_progress' || ev.status === 'started') {
      return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-blue-500/40 bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-blue-200">
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
          Cycle {ev.cycle} &middot; Active
        </span>
      );
    }
    if (ev.status === 'warning' || ev.status === 'failed') {
      return (
        <span className="whitespace-nowrap rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
          Cycle {ev.cycle} &middot; Flagged
        </span>
      );
    }
    return (
      <span className="whitespace-nowrap rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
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
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-6 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-white">Live Agent Orchestration</h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                isDemoMode
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              }`}
            >
              {isDemoMode ? 'DEMO MODE (Deterministic Simulation)' : 'LIVE GEMINI AI'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-300">
            Real-time SSE stream from FastAPI orchestrator &middot; Cycle {currentCycle} of 3
            {isRunning ? ` · Total elapsed: ${totalElapsedSec.toFixed(1)}s` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {showDemoFallback && (
            <button
              type="button"
              onClick={onSwitchToDemoMode}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/20 px-4 py-2.5 text-sm font-semibold text-amber-200 transition hover:bg-amber-500/30"
            >
              <Zap className="h-4 w-4" aria-hidden="true" />
              Switch to Demo Mode
            </button>
          )}
          {activePlan && !isRunning && (
            <button
              type="button"
              onClick={onGoToDashboard}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 hover:from-emerald-500 hover:to-teal-500"
            >
              Open Event Dashboard
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          {error && (
            <button
              type="button"
              onClick={onBackToForm}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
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
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                active
                  ? 'border-blue-500/50 bg-blue-500/15 text-blue-200'
                  : done
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : warn
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                  : 'border-slate-800 bg-slate-900/60 text-slate-400'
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
                <span className="h-2 w-2 rounded-full bg-slate-600" />
              )}
            </div>
          );
        })}
      </div>

      {showDemoFallback && isRunning && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 text-sm text-amber-200"
        >
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
            <span>
              Cycle {currentCycle} is taking longer than expected ({cycleElapsedSec.toFixed(0)}s).
              You can wait for Gemini or switch immediately to Demo Mode.
            </span>
          </div>
          <button
            type="button"
            onClick={onSwitchToDemoMode}
            className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            Switch to Demo Mode
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-sm text-rose-200"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" aria-hidden="true" />
            <div>
              <p className="font-semibold">Orchestration Stopped</p>
              <p className="text-rose-200">{error}</p>
            </div>
          </div>
          {!isDemoMode && (
            <button
              type="button"
              onClick={onSwitchToDemoMode}
              className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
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
          glowColor="rgba(59, 130, 246, 0.22)"
          className="rounded-2xl border border-blue-500/30 bg-slate-900/75 p-6"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300">
                <BrainCircuit className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-white">MASTERMIND</h2>
                <p className="text-xs text-slate-300">
                  Strategist &middot;{' '}
                  <span className="font-mono text-blue-300" aria-label="Mastermind elapsed time">
                    {mastermindElapsed}
                  </span>
                </p>
              </div>
            </div>
            {statusBadge(mastermindEv)}
          </div>

          <div className="mt-5 space-y-3 text-sm">
            <div className="rounded-xl border border-slate-800 bg-[#0b1021] p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Current Task
              </p>
              <p className="mt-1 text-slate-200">
                {mastermindEv?.phase || 'Awaiting orchestration start'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0b1021] p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Delegation Activity
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {activePlan?.mastermind_brief.execution_status ||
                  mastermindEv?.message ||
                  'Will analyze constraints and delegate deliverables.'}
              </p>
              {activePlan?.mastermind_brief.revision_directives &&
                activePlan.mastermind_brief.revision_directives.length > 0 && (
                  <ul className="mt-2 space-y-1 border-t border-slate-800 pt-2 text-xs text-blue-200">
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
          glowColor="rgba(139, 92, 246, 0.22)"
          className="rounded-2xl border border-violet-500/30 bg-slate-900/75 p-6"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                <ClipboardList className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-white">WORKHORSE</h2>
                <p className="text-xs text-slate-300">
                  Executor &middot;{' '}
                  <span className="font-mono text-violet-300" aria-label="Workhorse elapsed time">
                    {workhorseElapsed}
                  </span>
                </p>
              </div>
            </div>
            {statusBadge(workhorseEv)}
          </div>

          <div className="mt-5 space-y-3 text-sm">
            <div className="rounded-xl border border-slate-800 bg-[#0b1021] p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Latest Execution Update
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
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
                  className="rounded-xl border border-slate-800 bg-[#0b1021] p-2.5"
                >
                  <p className="text-[10px] uppercase text-slate-400">{d.label}</p>
                  <p className="mt-1 text-xs font-semibold text-violet-200">{d.val}</p>
                </div>
              ))}
            </div>
          </div>
        </TiltCard>

        {/* DEVIL'S ADVOCATE */}
        <TiltCard
          glowColor="rgba(245, 158, 11, 0.22)"
          className="rounded-2xl border border-amber-500/30 bg-slate-900/75 p-6"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-bold text-white">DEVIL&apos;S ADVOCATE</h2>
                <p className="text-xs text-slate-300">
                  Auditor &middot;{' '}
                  <span
                    className="font-mono text-amber-300"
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
            <div className="rounded-xl border border-slate-800 bg-[#0b1021] p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Validation Activity
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {daEv?.message || validatorEv?.message || 'Waiting for Workhorse deliverables...'}
              </p>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0b1021] px-3 py-2.5">
              <span className="text-xs text-slate-300">Audit Decision</span>
              {activePlan ? (
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold ${
                    activePlan.approval_status === 'APPROVED'
                      ? 'text-emerald-300'
                      : 'text-rose-300'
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
                <span className="text-xs text-slate-400">Pending</span>
              )}
            </div>
          </div>
        </TiltCard>
      </div>

      {/* Execution Timeline */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="h-5 w-5 text-violet-300" aria-hidden="true" />
            <h2 className="text-lg font-bold text-white">Backend Execution Timeline</h2>
          </div>
          <span className="text-xs text-slate-300">{events.length} events logged</span>
        </div>

        <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
          {events.map((ev, idx) => {
            const color =
              ev.agent === 'MASTERMIND'
                ? 'text-blue-300 border-blue-500/30 bg-blue-500/10'
                : ev.agent === 'WORKHORSE'
                ? 'text-violet-300 border-violet-500/30 bg-violet-500/10'
                : ev.agent === 'DEVILS_ADVOCATE'
                ? 'text-amber-300 border-amber-500/30 bg-amber-500/10'
                : ev.agent === 'VALIDATOR'
                ? 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10'
                : 'text-slate-200 border-slate-700 bg-slate-800';

            return (
              <div
                key={`${ev.timestamp}-${idx}`}
                className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-[#0b1021] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${color}`}
                  >
                    {ev.agent}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-white">{ev.phase}</span>
                      <span className="text-[11px] text-slate-400">Cycle {ev.cycle}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300">{ev.message}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-slate-400">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {new Date(ev.timestamp).toLocaleTimeString()}
                </div>
              </div>
            );
          })}
          {events.length === 0 && (
            <p className="text-sm text-slate-300">Connecting to orchestrator stream&hellip;</p>
          )}
        </div>
      </div>
    </div>
  );
};
