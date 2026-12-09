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
import { Hero3DOrb } from '../components/Hero3DOrb';
import { TiltCard } from '../components/TiltCard';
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
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 lg:py-12">
      {/* Executive Hero 2-Column Showcase */}
      <section className="animate-fade-up relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 lg:p-12">
        <div className="bg-grid-3d pointer-events-none absolute inset-0 opacity-70" />

        <div className="relative grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                Prompt Wars &times; Syntax Squad
              </span>

              {/* Inline Server Status Pill */}
              <span
                role="status"
                aria-live="polite"
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                  healthState === 'waking'
                    ? 'border-blue-200 bg-blue-50 text-blue-700'
                    : healthState === 'ready'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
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
                      className="ml-1 underline hover:text-slate-900"
                    >
                      Retry
                    </button>
                  </>
                )}
              </span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.3rem] lg:leading-[1.1]">
              Three AI Agents.{' '}
              <span className="bg-gradient-to-r from-indigo-700 via-blue-600 to-slate-800 bg-clip-text text-transparent">
                One Perfectly Planned Event.
              </span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Single-prompt AI planners hallucinate budgets, overlap schedules, and miss critical
              logistics. <strong className="text-slate-900">Agent CEO</strong> orchestrates{' '}
              <strong className="text-slate-900">Mastermind</strong>,{' '}
              <strong className="text-slate-900">Workhorse</strong>, and{' '}
              <strong className="text-slate-900">Devil&apos;s Advocate</strong>—verified by
              deterministic Python math checks so every rupee and minute adds up.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onStartPlanning}
                className="btn-shimmer inline-flex items-center gap-2 rounded-xl bg-[#0f172a] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800"
              >
                Start Planning
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onInstantDemo}
                className="btn-shimmer inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-5 py-3.5 text-sm font-semibold text-emerald-800 transition hover:-translate-y-0.5 hover:bg-emerald-100"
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
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-400 hover:bg-slate-50"
              >
                <Zap className="h-4 w-4 text-amber-600" aria-hidden="true" />
                ₹20k Workshop Preset
              </button>
            </div>
          </div>

          {/* Right Column: Deep Navy Executive 3D Agent Core Panel */}
          <div className="lg:col-span-5">
            <TiltCard
              glowColor="rgba(99, 102, 241, 0.22)"
              className="rounded-2xl border border-slate-800 bg-[#0f172a] p-5 text-white shadow-xl"
            >
              <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Interactive 3D Agent Core
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Move Cursor to Orbit
                </span>
              </div>

              <Hero3DOrb />

              <div className="mt-2 grid grid-cols-3 gap-2 border-t border-slate-800 pt-3 text-center">
                <div className="rounded-lg bg-slate-900/90 p-2">
                  <p className="text-sm font-extrabold text-emerald-300">25/25</p>
                  <p className="text-[10px] text-slate-300">Demo Benchmark</p>
                </div>
                <div className="rounded-lg bg-slate-900/90 p-2">
                  <p className="text-sm font-extrabold text-blue-300">0</p>
                  <p className="text-[10px] text-slate-300">Budget Overruns</p>
                </div>
                <div className="rounded-lg bg-slate-900/90 p-2">
                  <p className="text-sm font-extrabold text-indigo-300">.ics + PDF</p>
                  <p className="text-[10px] text-slate-300">Instant Export</p>
                </div>
              </div>
            </TiltCard>
          </div>
        </div>
      </section>

      {/* Problem vs Solution */}
      <section className="grid gap-6 md:grid-cols-2">
        <TiltCard
          glowColor="rgba(225, 29, 72, 0.06)"
          className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm"
        >
          <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-rose-700">
            <AlertTriangle className="h-4 w-4 text-rose-600" aria-hidden="true" />
            Why Manual &amp; Single-AI Planning Fails
          </div>
          <ul className="space-y-2.5 text-sm text-slate-600">
            <li>&bull; Silent budget overruns when line items don&apos;t sum to the ceiling.</li>
            <li>&bull; Overlapping activity blocks or missing setup and cleanup buffers.</li>
            <li>&bull; Forgotten operational tasks (AV checks, vendor settlements, permits).</li>
            <li>&bull; Single LLM outputs rarely critique or correct their own math.</li>
          </ul>
        </TiltCard>

        <TiltCard
          glowColor="rgba(5, 150, 105, 0.06)"
          className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm"
        >
          <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            The Agent CEO Advantage
          </div>
          <ul className="space-y-2.5 text-sm text-slate-600">
            <li>&bull; Independent critique loop (up to 3 cycles) enforces quality before approval.</li>
            <li>&bull; Deterministic Python checks verify every rupee, percentage, and minute.</li>
            <li>&bull; Unresolved issues after 3 cycles escalate transparently for human review.</li>
            <li>&bull; Instant dashboard with Donut charts, checklist, .ics calendar &amp; PDF export.</li>
          </ul>
        </TiltCard>
      </section>

      {/* Three Agent Introduction 3D Tilt Cards */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Meet the Three-Agent Executive Team</h2>
          <p className="text-sm text-slate-600">
            Distinct markdown prompts, strict JSON schemas, and centralized orchestration.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <TiltCard
            glowColor="rgba(37, 99, 235, 0.08)"
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-300"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <BrainCircuit className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Agent 01 &middot; Strategic Orchestrator
            </div>
            <h3 className="mt-1 text-xl font-bold text-slate-900">MASTERMIND</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Acts as CEO. Decomposes budget, date, guest count, and requirements into clear
              objectives, assigns tasks to Workhorse, and translates audit feedback into exact
              revision directives.
            </p>
          </TiltCard>

          <TiltCard
            glowColor="rgba(79, 70, 229, 0.08)"
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-300"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <ClipboardList className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
              Agent 02 &middot; Execution Specialist
            </div>
            <h3 className="mt-1 text-xl font-bold text-slate-900">WORKHORSE</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Builds three structured deliverables: a non-overlapping chronological schedule, an
              INR budget allocation with contingency, and a 3-phase operational checklist.
            </p>
          </TiltCard>

          <TiltCard
            glowColor="rgba(217, 119, 6, 0.08)"
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-amber-300"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              Agent 03 &middot; Independent Auditor
            </div>
            <h3 className="mt-1 text-xl font-bold text-slate-900">DEVIL&apos;S ADVOCATE</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Combines deterministic Python validation with semantic risk auditing to detect budget
              overruns, schedule overlaps, missing tasks, and logistical blind spots.
            </p>
          </TiltCard>
        </div>
      </section>

      {/* How It Works Visual Flow */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-2">
          <RefreshCw className="h-5 w-5 text-indigo-700" aria-hidden="true" />
          <h2 className="text-xl font-bold text-slate-900">How the Revision Loop Works</h2>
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
              className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:-translate-y-0.5 hover:border-indigo-300"
            >
              <span className="text-xs font-semibold text-indigo-700">{item.step}</span>
              <h4 className="mt-1 font-semibold text-slate-900">{item.title}</h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
