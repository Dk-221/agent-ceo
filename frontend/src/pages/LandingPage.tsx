import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Play,
  RefreshCw,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { HealthConnectionState } from '../App';
import { EventRequest, HealthStatus } from '../types/event';

interface LandingPageProps {
  onStartPlanning: () => void;
  onQuickPreset: (preset: Partial<EventRequest>) => void;
  onInstantDemo: () => void;
  healthState: HealthConnectionState;
  health: HealthStatus | null;
  onRetryHealth: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartPlanning,
  onQuickPreset,
  onInstantDemo,
  healthState,
  health,
  onRetryHealth,
}) => {
  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-8 sm:px-6 lg:py-12">
      {/* Hero 2-Column Showcase */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-800/90 bg-gradient-to-br from-[#0e1529] via-[#111933] to-[#1e1b4b]/70 p-6 shadow-2xl sm:p-10 lg:p-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-12 h-72 w-72 rounded-full bg-blue-600/15 blur-3xl" />

        <div className="relative grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3.5 py-1 text-xs font-semibold text-violet-200">
                <Sparkles className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                Prompt Wars &times; Syntax Squad
              </span>

              {/* Inline Server Status Pill */}
              <span
                role="status"
                aria-live="polite"
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                  healthState === 'waking'
                    ? 'border-blue-500/30 bg-blue-500/10 text-blue-200'
                    : healthState === 'ready'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
                }`}
              >
                {healthState === 'waking' && (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    Waking up server&hellip;
                  </>
                )}
                {healthState === 'ready' && (
                  <>
                    <Server className="h-3 w-3" aria-hidden="true" />
                    {health?.live_ai_available
                      ? `Live AI Ready (${health.gemini_model})`
                      : 'Server Ready (Demo Mode)'}
                  </>
                )}
                {healthState === 'offline' && (
                  <>
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    Server offline
                    <button
                      type="button"
                      onClick={onRetryHealth}
                      className="ml-1 underline hover:text-white"
                    >
                      Retry
                    </button>
                  </>
                )}
              </span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.35rem] lg:leading-[1.1]">
              Three AI Agents.{' '}
              <span className="bg-gradient-to-r from-violet-300 via-blue-300 to-cyan-300 bg-clip-text text-transparent">
                One Perfectly Planned Event.
              </span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Single-prompt AI planners hallucinate budgets, overlap schedules, and miss critical
              logistics. <strong className="text-white">Agent CEO</strong> orchestrates{' '}
              <strong>Mastermind</strong>, <strong>Workhorse</strong>, and{' '}
              <strong>Devil&apos;s Advocate</strong>—verified by deterministic Python math checks
              so every rupee and minute adds up.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onStartPlanning}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 transition hover:from-violet-500 hover:to-blue-500"
              >
                Start Planning
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onInstantDemo}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-5 py-3.5 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Run Instant Demo
              </button>

              <button
                type="button"
                onClick={() =>
                  onQuickPreset({
                    event_name: 'Campus AI & Cloud Workshop',
                    event_type: 'Workshop',
                    total_budget_inr: 20000,
                    guest_count: 100,
                    event_duration_hours: 4,
                    event_start_time: '09:30',
                    event_location: 'Main Seminar Hall',
                  })
                }
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3.5 text-sm font-medium text-slate-200 transition hover:border-violet-500/60 hover:bg-slate-800"
              >
                <Zap className="h-4 w-4 text-amber-300" aria-hidden="true" />
                ₹20k Workshop Preset
              </button>
            </div>
          </div>

          {/* Right Column: Visual Multi-Agent Control Room Preview */}
          <div className="rounded-2xl border border-slate-700/70 bg-[#080d1c]/90 p-5 shadow-xl lg:col-span-5">
            <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Orchestration Loop Preview
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Max 3 Cycles
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-950/20 p-3">
                <BrainCircuit className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-white">1. Mastermind Delegates</p>
                  <p className="mt-0.5 text-slate-300">
                    Sets INR budget ceiling, guest scaling &amp; zero-overlap rules.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-violet-500/30 bg-violet-950/20 p-3">
                <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-white">2. Workhorse Executes</p>
                  <p className="mt-0.5 text-slate-300">
                    Generates Schedule, INR Budget + Contingency, and 3-Phase Checklist.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-950/20 p-3">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-white">3. Devil&apos;s Advocate + Python Checks</p>
                  <p className="mt-0.5 text-slate-300">
                    Catches ₹ overruns &amp; time conflicts; triggers Cycle 2 fix if needed.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-800 pt-3 text-center">
              <div className="rounded-lg bg-slate-900/90 p-2">
                <p className="text-sm font-extrabold text-emerald-300">25/25</p>
                <p className="text-[10px] text-slate-400">Demo Benchmark</p>
              </div>
              <div className="rounded-lg bg-slate-900/90 p-2">
                <p className="text-sm font-extrabold text-blue-300">0</p>
                <p className="text-[10px] text-slate-400">Budget Overruns</p>
              </div>
              <div className="rounded-lg bg-slate-900/90 p-2">
                <p className="text-sm font-extrabold text-violet-300">.ics + PDF</p>
                <p className="text-[10px] text-slate-400">Instant Export</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem vs Solution */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-rose-500/25 bg-rose-950/15 p-6">
          <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-rose-200">
            <AlertTriangle className="h-4 w-4 text-rose-300" aria-hidden="true" />
            Why Manual &amp; Single-AI Planning Fails
          </div>
          <ul className="space-y-2.5 text-sm text-slate-200">
            <li>&bull; Silent budget overruns when line items don&apos;t sum to the ceiling.</li>
            <li>&bull; Overlapping activity blocks or missing setup and cleanup buffers.</li>
            <li>&bull; Forgotten operational tasks (AV checks, vendor settlements, permits).</li>
            <li>&bull; Single LLM outputs rarely critique or correct their own math.</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-950/15 p-6">
          <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-emerald-200">
            <CheckCircle2 className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            The Agent CEO Advantage
          </div>
          <ul className="space-y-2.5 text-sm text-slate-200">
            <li>&bull; Independent critique loop (up to 3 cycles) enforces quality before approval.</li>
            <li>&bull; Deterministic Python checks verify every rupee, percentage, and minute.</li>
            <li>&bull; Unresolved issues after 3 cycles escalate transparently for human review.</li>
            <li>&bull; Instant dashboard with Donut charts, checklist, .ics calendar &amp; PDF export.</li>
          </ul>
        </div>
      </section>

      {/* Three Agent Introduction Cards */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-white">Meet the Three-Agent Executive Team</h2>
          <p className="text-sm text-slate-300">
            Distinct markdown prompts, strict JSON schemas, and centralized orchestration.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-blue-500/30 bg-slate-900/70 p-6 transition hover:border-blue-400/50">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300">
              <BrainCircuit className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-300">
              Agent 01 &middot; Strategic Orchestrator
            </div>
            <h3 className="mt-1 text-xl font-bold text-white">MASTERMIND</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Acts as CEO. Decomposes budget, date, guest count, and requirements into clear
              objectives, assigns tasks to Workhorse, and translates audit feedback into exact
              revision directives.
            </p>
          </div>

          <div className="rounded-2xl border border-violet-500/30 bg-slate-900/70 p-6 transition hover:border-violet-400/50">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
              <ClipboardList className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="text-xs font-semibold uppercase tracking-wider text-violet-300">
              Agent 02 &middot; Execution Specialist
            </div>
            <h3 className="mt-1 text-xl font-bold text-white">WORKHORSE</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Builds three structured deliverables: a non-overlapping chronological schedule, an
              INR budget allocation with contingency, and a 3-phase operational checklist.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-500/30 bg-slate-900/70 p-6 transition hover:border-amber-400/50">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Agent 03 &middot; Independent Auditor
            </div>
            <h3 className="mt-1 text-xl font-bold text-white">DEVIL&apos;S ADVOCATE</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Combines deterministic Python validation with semantic risk auditing to detect budget
              overruns, schedule overlaps, missing tasks, and logistical blind spots.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works Visual Flow */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-2">
          <RefreshCw className="h-5 w-5 text-violet-300" aria-hidden="true" />
          <h2 className="text-xl font-bold text-white">How the Revision Loop Works</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { step: '1. Input', title: 'Event Brief', desc: 'Budget (INR), guests, date, type, and constraints.' },
            { step: '2. Mastermind', title: 'Decompose & Assign', desc: 'Establishes hard caps and delegates deliverables.' },
            { step: '3. Workhorse', title: 'Generate Plan', desc: 'Produces Schedule, Budget Breakdown & Checklist.' },
            { step: '4. Devil’s Advocate', title: 'Audit & Validate', desc: 'Python math checks + AI semantic risk audit.' },
            { step: '5. Loop / Approve', title: 'Up to 3 Cycles', desc: 'Fixes issues via Mastermind or flags Human Review.' },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-slate-800 bg-[#0b1021] p-4"
            >
              <span className="text-xs font-semibold text-violet-300">{item.step}</span>
              <h4 className="mt-1 font-semibold text-white">{item.title}</h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
