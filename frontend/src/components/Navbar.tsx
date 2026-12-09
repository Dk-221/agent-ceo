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
    <header className="no-print sticky top-0 z-40 border-b border-slate-800/80 bg-[#070b16]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          aria-label="Agent CEO Home"
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-2.5 text-left transition hover:opacity-90"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-500 shadow-lg shadow-violet-600/25">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-white">AGENT CEO</span>
              <span className="hidden rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-violet-200 sm:inline-block">
                3-Agent AI
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              Mastermind &middot; Workhorse &middot; Devil&apos;s Advocate
            </p>
          </div>
        </button>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/80 p-1"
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
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition sm:px-3 sm:text-sm ${
                  active
                    ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-sm'
                    : item.disabled
                    ? 'cursor-not-allowed text-slate-500'
                    : 'text-slate-200 hover:bg-slate-800 hover:text-white'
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
                className="max-w-[140px] rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-violet-500 focus:outline-none sm:max-w-[170px]"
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
                className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-rose-500/50 hover:text-rose-300"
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
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                healthState === 'offline'
                  ? 'bg-rose-400'
                  : isDemo
                  ? 'bg-amber-400'
                  : 'bg-emerald-400 animate-pulse'
              }`}
            />
            {isDemo ? 'DEMO MODE' : 'LIVE AI'}
          </div>
        </div>
      </div>
    </header>
  );
};
