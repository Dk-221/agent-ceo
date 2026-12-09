import React, { useState } from 'react';
import { CalendarPlus, Check, Copy, FileDown, Printer } from 'lucide-react';
import { PlanResponse } from '../types/event';
import {
  copyPlanToClipboard,
  downloadPlanPdf,
  downloadScheduleIcs,
  formatPlanAsText,
} from '../utils/exportPlan';
import { formatINRPrecise } from '../utils/format';

interface ExportPageProps {
  data: PlanResponse;
}

export const ExportPage: React.FC<ExportPageProps> = ({ data }) => {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'fallback'>('idle');

  const handleCopy = async () => {
    const ok = await copyPlanToClipboard(data);
    setCopyState(ok ? 'copied' : 'fallback');
    if (ok) {
      setTimeout(() => setCopyState('idle'), 2500);
    }
  };

  const handleDownloadPdf = () => {
    downloadPlanPdf(data);
  };

  const handleDownloadIcs = () => {
    downloadScheduleIcs(data);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="no-print flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Export Event Plan</h1>
          <p className="mt-1 text-sm text-slate-600">
            Download a formatted PDF, export schedule to .ics calendar, copy text, or print.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleDownloadPdf}
            aria-label="Download full plan as PDF"
            className="btn-shimmer inline-flex items-center gap-2 rounded-xl bg-[#0f172a] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
          >
            <FileDown className="h-4 w-4" aria-hidden="true" />
            Download PDF
          </button>

          <button
            type="button"
            onClick={handleDownloadIcs}
            aria-label="Download schedule as .ics calendar"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <CalendarPlus className="h-4 w-4 text-blue-700" aria-hidden="true" />
            Download .ics
          </button>

          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy full plan text to clipboard"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            {copyState === 'copied' ? (
              <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            {copyState === 'copied'
              ? 'Copied!'
              : copyState === 'fallback'
              ? 'Select & Copy Below'
              : 'Copy Plan'}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            aria-label="Print event plan"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print Plan
          </button>
        </div>
      </div>

      {copyState === 'fallback' && (
        <div className="no-print rounded-2xl border border-amber-300 bg-amber-50 p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-amber-900">
              Clipboard access restricted by browser — press Ctrl+C / Cmd+C to copy:
            </p>
            <button
              type="button"
              onClick={() => setCopyState('idle')}
              className="text-xs font-semibold text-slate-700 underline hover:text-slate-900"
            >
              Close
            </button>
          </div>
          <textarea
            readOnly
            rows={8}
            onFocus={(e) => e.currentTarget.select()}
            value={formatPlanAsText(data)}
            className="w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-xs text-slate-800"
          />
        </div>
      )}

      {/* Printable Preview */}
      <article className="print-surface space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="border-b border-slate-200 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-extrabold text-slate-900">
              {data.event_input.event_name}
            </h2>
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
              {data.mode_label}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {data.event_input.event_type} &middot; {data.event_input.event_date} at{' '}
            {data.event_input.event_start_time} ({data.event_input.event_duration_hours}h) &middot;{' '}
            {data.event_input.guest_count} Guests &middot; Status: {data.approval_status}
          </p>
        </div>

        <section>
          <h3 className="mb-2 text-base font-bold text-indigo-800">1. Chronological Schedule</h3>
          <div className="space-y-2 text-sm">
            {data.plan.schedule.map((s, idx) => (
              <div key={idx} className="flex flex-col gap-0.5 border-b border-slate-100 pb-2">
                <div className="font-semibold text-slate-900">
                  {s.start_time} – {s.end_time} ({s.duration_minutes}m) &middot; {s.activity_name}
                </div>
                <div className="text-xs text-slate-600">{s.description}</div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-base font-bold text-indigo-800">
            2. Budget Summary &amp; Categories
          </h3>
          <p className="mb-2 text-xs text-slate-600">
            Total Budget: {formatINRPrecise(data.budget_summary.total_budget_inr)} | Allocated:{' '}
            {formatINRPrecise(data.budget_summary.total_allocated_inr)} | Remaining:{' '}
            {formatINRPrecise(data.budget_summary.remaining_inr)}
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {data.plan.budget_allocation.map((b, i) => (
              <div key={i} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs">
                <div className="flex justify-between font-semibold text-slate-900">
                  <span>{b.category}</span>
                  <span>
                    {formatINRPrecise(b.allocated_amount_inr)} ({b.percentage}%)
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{b.explanation}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-base font-bold text-indigo-800">3. Task Checklist</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            {(['Before Event', 'During Event', 'After Event'] as const).map((phase) => (
              <div key={phase} className="text-xs">
                <h4 className="mb-1.5 font-bold uppercase tracking-wider text-slate-800">
                  {phase}
                </h4>
                <ul className="space-y-1.5 text-slate-700">
                  {data.plan.checklist
                    .filter((t) => t.phase === phase)
                    .map((t) => (
                      <li key={t.id}>
                        {t.status === 'Completed' ? '☑' : '☐'} [{t.priority}] {t.task_name} (
                        {t.deadline})
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </article>
    </div>
  );
};
