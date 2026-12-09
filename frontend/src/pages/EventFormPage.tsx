import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Clock,
  IndianRupee,
  MapPin,
  RotateCcw,
  Sparkles,
  Users,
  Wand2,
} from 'lucide-react';
import { EventRequest, EventType, ExecutionMode, HealthStatus } from '../types/event';
import { formatINR } from '../utils/format';

interface EventFormPageProps {
  initialPreset?: Partial<EventRequest> | null;
  health: HealthStatus | null;
  isSubmitting: boolean;
  serverError: string | null;
  onSubmit: (request: EventRequest) => void;
}

const EVENT_TYPES: EventType[] = [
  'College Fest',
  'Workshop',
  'Conference',
  'Birthday Party',
  'Wedding',
  'Corporate Event',
  'Custom',
];

function defaultDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return d.toISOString().split('T')[0];
}

function emptyForm(): EventRequest {
  return {
    event_name: '',
    event_type: 'Workshop',
    event_date: defaultDateStr(),
    event_start_time: '09:30',
    event_duration_hours: 4,
    total_budget_inr: 20000,
    guest_count: 100,
    event_location: '',
    additional_requirements: '',
    special_instructions: '',
    food_preferences: '',
    event_theme: '',
    mode: 'auto',
  };
}

export const EventFormPage: React.FC<EventFormPageProps> = ({
  initialPreset,
  health,
  isSubmitting,
  serverError,
  onSubmit,
}) => {
  const [form, setForm] = useState<EventRequest>(() => emptyForm());
  const [activePresetKey, setActivePresetKey] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialPreset) {
      setForm((prev) => ({
        ...prev,
        ...initialPreset,
      }));
    }
  }, [initialPreset]);

  const applyPreset = (key: string, preset: Partial<EventRequest>) => {
    setForm((prev) => ({ ...prev, ...preset }));
    setActivePresetKey(key);
    setErrors({});
  };

  const handleReset = () => {
    setForm(emptyForm());
    setActivePresetKey(null);
    setErrors({});
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!form.event_name || form.event_name.trim().length < 2) {
      next.event_name = 'Enter an event name (at least 2 characters).';
    }
    if (!form.event_date) {
      next.event_date = 'Select a valid event date.';
    }
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(form.event_start_time)) {
      next.event_start_time = 'Enter a valid start time (HH:MM).';
    }
    if (
      !Number.isFinite(form.event_duration_hours) ||
      form.event_duration_hours <= 0 ||
      form.event_duration_hours > 72
    ) {
      next.event_duration_hours = 'Duration must be between 0.5 and 72 hours.';
    }
    if (!Number.isFinite(form.total_budget_inr) || form.total_budget_inr <= 0) {
      next.total_budget_inr = 'Total budget must be greater than ₹0.';
    }
    if (!Number.isInteger(form.guest_count) || form.guest_count <= 0) {
      next.guest_count = 'Guest count must be a positive whole number.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload: EventRequest = {
      ...form,
      event_name: form.event_name.trim(),
      event_location: form.event_location?.trim() || undefined,
      additional_requirements: form.additional_requirements?.trim() || undefined,
      special_instructions: form.special_instructions?.trim() || undefined,
      food_preferences: form.food_preferences?.trim() || undefined,
      event_theme: form.event_theme?.trim() || undefined,
    };
    onSubmit(payload);
  };

  const perGuest =
    form.guest_count > 0 && form.total_budget_inr > 0
      ? Math.round(form.total_budget_inr / form.guest_count)
      : 0;

  const presets = [
    {
      key: 'workshop',
      title: 'College Workshop',
      meta: '₹20,000 · 100 guests · 4h',
      data: {
        event_name: 'AI & Full-Stack Workshop',
        event_type: 'Workshop' as EventType,
        total_budget_inr: 20000,
        guest_count: 100,
        event_duration_hours: 4,
        event_start_time: '09:30',
        event_location: 'Auditorium Block B',
        food_preferences: 'Veg snacks & tea/coffee',
        event_theme: 'Hands-on Tech',
      },
    },
    {
      key: 'fest',
      title: 'College Fest',
      meta: '₹1,00,000 · 500 guests · 8h',
      data: {
        event_name: 'SyntaxFest Annual College Fest',
        event_type: 'College Fest' as EventType,
        total_budget_inr: 100000,
        guest_count: 500,
        event_duration_hours: 8,
        event_start_time: '09:00',
        event_location: 'University Main Ground & Audi',
        food_preferences: 'Food stalls & VIP catering',
        event_theme: 'Cyberpunk Neon',
      },
    },
    {
      key: 'birthday',
      title: 'Birthday Party',
      meta: '₹10,000 · 30 guests · 3.5h',
      data: {
        event_name: 'Riya 21st Birthday Party',
        event_type: 'Birthday Party' as EventType,
        total_budget_inr: 10000,
        guest_count: 30,
        event_duration_hours: 3.5,
        event_start_time: '18:30',
        event_location: 'Rooftop Lounge',
        food_preferences: 'Finger food, mocktails & chocolate cake',
        event_theme: 'Midnight Starlight',
      },
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">Create Event Brief</h1>
          <p className="mt-1 text-sm text-slate-300">
            Provide constraints. Mastermind, Workhorse, and Devil&apos;s Advocate will plan,
            audit, and refine your event.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Form
        </button>
      </div>

      {/* Quick-Fill Sample Briefs */}
      <div className="grid gap-3 sm:grid-cols-3">
        {presets.map((p) => {
          const selected = activePresetKey === p.key;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => applyPreset(p.key, p.data)}
              className={`rounded-xl border p-3.5 text-left transition ${
                selected
                  ? 'border-violet-500 bg-violet-500/15'
                  : 'border-slate-800 bg-slate-900/70 hover:border-violet-500/50 hover:bg-slate-900'
              }`}
            >
              <p className="text-xs font-bold text-white">{p.title}</p>
              <p className="mt-0.5 text-[11px] text-slate-300">{p.meta}</p>
            </button>
          );
        })}
      </div>

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" aria-hidden="true" />
          <div>
            <p className="font-semibold">Execution Error</p>
            <p className="text-rose-200">{serverError}</p>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/75 p-6 shadow-xl sm:p-8"
      >
        {/* Required Section */}
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-violet-300">
              Required Event Details
            </h2>
            {perGuest > 0 && (
              <span
                className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${
                  perGuest < 150
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                }`}
              >
                {formatINR(perGuest)} / guest {perGuest < 150 ? '(Tight Budget)' : ''}
              </span>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="ev-name" className="mb-1.5 block text-sm font-medium text-slate-200">
                Event Name *
              </label>
              <input
                id="ev-name"
                type="text"
                maxLength={120}
                value={form.event_name}
                onChange={(e) => setForm({ ...form, event_name: e.target.value })}
                placeholder="e.g., SyntaxFest 2026 Tech Symposium"
                className="w-full rounded-xl border border-slate-700 bg-[#0b1021] px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:border-violet-500 focus:outline-none"
              />
              {errors.event_name && (
                <p className="mt-1 text-xs text-rose-300">{errors.event_name}</p>
              )}
            </div>

            <div>
              <label htmlFor="ev-type" className="mb-1.5 block text-sm font-medium text-slate-200">
                Event Type *
              </label>
              <select
                id="ev-type"
                value={form.event_type}
                onChange={(e) => setForm({ ...form, event_type: e.target.value as EventType })}
                className="w-full rounded-xl border border-slate-700 bg-[#0b1021] px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ev-date"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-200"
              >
                <Calendar className="h-4 w-4 text-slate-300" aria-hidden="true" />
                Event Date *
              </label>
              <input
                id="ev-date"
                type="date"
                value={form.event_date}
                onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-[#0b1021] px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
              {errors.event_date && (
                <p className="mt-1 text-xs text-rose-300">{errors.event_date}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="ev-time"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-200"
              >
                <Clock className="h-4 w-4 text-slate-300" aria-hidden="true" />
                Start Time *
              </label>
              <input
                id="ev-time"
                type="time"
                value={form.event_start_time}
                onChange={(e) => setForm({ ...form, event_start_time: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-[#0b1021] px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
              {errors.event_start_time && (
                <p className="mt-1 text-xs text-rose-300">{errors.event_start_time}</p>
              )}
            </div>

            <div>
              <label htmlFor="ev-dur" className="mb-1.5 block text-sm font-medium text-slate-200">
                Duration (Hours) *
              </label>
              <input
                id="ev-dur"
                type="number"
                step="any"
                min="0.5"
                max="72"
                value={form.event_duration_hours}
                onChange={(e) =>
                  setForm({ ...form, event_duration_hours: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-700 bg-[#0b1021] px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
              {errors.event_duration_hours && (
                <p className="mt-1 text-xs text-rose-300">{errors.event_duration_hours}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="ev-budget"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-200"
              >
                <IndianRupee className="h-4 w-4 text-slate-300" aria-hidden="true" />
                Total Budget (INR) *
              </label>
              <input
                id="ev-budget"
                type="number"
                min="1"
                step="any"
                value={form.total_budget_inr}
                onChange={(e) => setForm({ ...form, total_budget_inr: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-700 bg-[#0b1021] px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
              {errors.total_budget_inr && (
                <p className="mt-1 text-xs text-rose-300">{errors.total_budget_inr}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="ev-guests"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-200"
              >
                <Users className="h-4 w-4 text-slate-300" aria-hidden="true" />
                Number of Guests *
              </label>
              <input
                id="ev-guests"
                type="number"
                min="1"
                step="1"
                value={form.guest_count}
                onChange={(e) =>
                  setForm({ ...form, guest_count: Math.floor(Number(e.target.value)) })
                }
                className="w-full rounded-xl border border-slate-700 bg-[#0b1021] px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
              {errors.guest_count && (
                <p className="mt-1 text-xs text-rose-300">{errors.guest_count}</p>
              )}
            </div>
          </div>
        </div>

        {/* Optional Section */}
        <div className="border-t border-slate-800 pt-6">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-blue-300">
            Optional Context &amp; Preferences
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ev-loc"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-200"
              >
                <MapPin className="h-4 w-4 text-slate-300" aria-hidden="true" />
                Event Location
              </label>
              <input
                id="ev-loc"
                type="text"
                maxLength={200}
                value={form.event_location || ''}
                onChange={(e) => setForm({ ...form, event_location: e.target.value })}
                placeholder="e.g., Campus Auditorium / Bengaluru"
                className="w-full rounded-xl border border-slate-700 bg-[#0b1021] px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-theme" className="mb-1.5 block text-sm font-medium text-slate-200">
                Event Theme
              </label>
              <input
                id="ev-theme"
                type="text"
                maxLength={150}
                value={form.event_theme || ''}
                onChange={(e) => setForm({ ...form, event_theme: e.target.value })}
                placeholder="e.g., Futuristic Tech, Minimalist, Retro"
                className="w-full rounded-xl border border-slate-700 bg-[#0b1021] px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="ev-food" className="mb-1.5 block text-sm font-medium text-slate-200">
                Food Preferences
              </label>
              <input
                id="ev-food"
                type="text"
                maxLength={300}
                value={form.food_preferences || ''}
                onChange={(e) => setForm({ ...form, food_preferences: e.target.value })}
                placeholder="e.g., Pure Veg buffet, tea/coffee breaks, Jain options"
                className="w-full rounded-xl border border-slate-700 bg-[#0b1021] px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-req" className="mb-1.5 block text-sm font-medium text-slate-200">
                Additional Requirements
              </label>
              <textarea
                id="ev-req"
                rows={2}
                maxLength={1000}
                value={form.additional_requirements || ''}
                onChange={(e) => setForm({ ...form, additional_requirements: e.target.value })}
                placeholder="e.g., High-speed Wi-Fi, 2 wireless mics, live streaming"
                className="w-full rounded-xl border border-slate-700 bg-[#0b1021] px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-inst" className="mb-1.5 block text-sm font-medium text-slate-200">
                Special Instructions
              </label>
              <textarea
                id="ev-inst"
                rows={2}
                maxLength={1000}
                value={form.special_instructions || ''}
                onChange={(e) => setForm({ ...form, special_instructions: e.target.value })}
                placeholder="e.g., Chief guest arrives at 11:00 AM, wheelchair accessibility"
                className="w-full rounded-xl border border-slate-700 bg-[#0b1021] px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Execution Mode */}
        <div className="border-t border-slate-800 pt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">Orchestration Mode</h3>
            <span className="text-xs text-slate-300">
              {health?.live_ai_available
                ? `Backend Live Gemini Ready (${health.gemini_model})`
                : 'No GEMINI_API_KEY active — Auto runs Demo Mode'}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {(
              [
                {
                  id: 'auto' as ExecutionMode,
                  title: 'Auto (Recommended)',
                  desc: health?.live_ai_available
                    ? 'Uses Live Gemini AI'
                    : 'Uses Demo Mode safely',
                },
                {
                  id: 'live' as ExecutionMode,
                  title: 'Live Gemini AI',
                  desc: 'Forces real Google Gemini calls',
                },
                {
                  id: 'demo' as ExecutionMode,
                  title: 'Demo Mode',
                  desc: 'Deterministic 2-cycle simulation',
                },
              ] as const
            ).map((opt) => {
              const active = form.mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setForm({ ...form, mode: opt.id })}
                  className={`rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-violet-500 bg-violet-500/15'
                      : 'border-slate-800 bg-[#0b1021] hover:border-slate-700'
                  }`}
                >
                  <p className="text-xs font-bold text-white">{opt.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-300">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-6 py-4 text-base font-bold tracking-wide text-white shadow-lg shadow-violet-600/30 transition hover:from-violet-500 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Sparkles className="h-5 w-5 animate-spin" aria-hidden="true" />
              ORCHESTRATING AGENTS...
            </>
          ) : (
            <>
              <Wand2 className="h-5 w-5" aria-hidden="true" />
              GENERATE MY EVENT PLAN
            </>
          )}
        </button>
      </form>
    </div>
  );
};
