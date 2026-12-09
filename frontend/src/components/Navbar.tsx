import React from 'react';
import {
  Activity,
  Bot,
  CalendarPlus,
  Download,
  LayoutDashboard,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { HealthConnectionState } from '../App';
import { HealthStatus, PlanResponse } from '../types/event';

export type PageId = 'landing' | 'create' | 'agents' | 'dashboard' | 'export';

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  health: HealthStatus | null;
  healthState: HealthConnectionState;
  activePlan: PlanResponse | null;
  savedPlans: PlanResponse[];
  onSelectSavedPlan: (planId: string) => void;
  onDeleteSavedPlan: (planId: string) => void;
  isRunning: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  health,
  healthState,
  activePlan,
  savedPlans,
  onSelectSavedPlan,
  onDeleteSavedPlan,
  isRunning,
}) => {
  const navItems: { id: PageId; label: string; icon: React.ReactNode; disabled?: boolean }[] = [
    { id: 'landing', label: 'Overview', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'create', label: 'Plan Event', icon: <CalendarPlus className="h-4 w-4" /> },
    {
      id: 'agents',
      label: 'Live Agents',
      icon: <Activity className="h-4 w-4" />,
      disabled: !isRunning && !activePlan,
    },
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="h-4 w-4" />,
      disabled: !activePlan,
    },
    {
      id: 'export',
      label: 'Export',
      icon: <Download className="h-4 w-4" />,
      disabled: !activePlan,
    },
  ];

  const isDemo = activePlan ? activePlan.mode_used === 'demo' : !health?.live_ai_available;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          aria-label="Agent CEO Home"
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-2.5 text-left transition hover:opacity-85"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f172a] shadow-sm">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-slate-900">AGENT CEO</span>
              <span className="hidden rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-700 sm:inline-block">
                Executive AI
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-500 sm:block">
              Mastermind &middot; Workhorse &middot; Devil&apos;s Advocate
            </p>
          </div>
        </button>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1"
        >
          {navItems.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                title={item.label}
                disabled={item.disabled}
                onClick={() => onNavigate(item.id)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 sm:text-sm ${
                  active
                    ? 'bg-[#0f172a] text-white shadow-sm'
                    : item.disabled
                    ? 'cursor-not-allowed text-slate-400'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                {item.icon}
                <span className="hidden md:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {savedPlans.length > 0 && activePlan && (
            <div className="flex items-center gap-1">
              <select
                aria-label="Switch saved event plan"
                value={activePlan.plan_id}
                onChange={(e) => onSelectSavedPlan(e.target.value)}
                className="max-w-[140px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-600 focus:outline-none sm:max-w-[170px]"
              >
                {savedPlans.map((p) => (
                  <option key={p.plan_id} value={p.plan_id}>
                    {p.event_input.event_name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                title="Delete current saved plan"
                aria-label="Delete current saved plan"
                onClick={() => onDeleteSavedPlan(activePlan.plan_id)}
                className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <div
            title={
              healthState === 'waking'
                ? 'Backend warming up'
                : healthState === 'offline'
                ? 'Backend unreachable'
                : 'Backend connected'
            }
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              isDemo
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-emerald-300 bg-emerald-50 text-emerald-800'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                healthState === 'offline'
                  ? 'bg-rose-500'
                  : isDemo
                  ? 'bg-amber-500'
                  : 'bg-emerald-500 animate-pulse'
              }`}
            />
            {isDemo ? 'DEMO MODE' : 'LIVE AI'}
          </div>
        </div>
      </div>
    </header>
  );
};
