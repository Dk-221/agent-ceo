import { useCallback, useEffect, useRef, useState } from 'react';
import { Navbar, PageId } from './components/Navbar';
import { DashboardPage } from './pages/DashboardPage';
import { EventFormPage } from './pages/EventFormPage';
import { ExportPage } from './pages/ExportPage';
import { LandingPage } from './pages/LandingPage';
import { LiveAgentsPage } from './pages/LiveAgentsPage';
import { checkHealth, generateEventPlanStream } from './services/api';
import { EventRequest, ExecutionEvent, HealthStatus, PlanResponse } from './types/event';
import {
  deleteStoredPlan,
  getActivePlanId,
  loadSavedPlans,
  savePlanToStorage,
  setActivePlanId,
  updateStoredPlan,
} from './utils/storage';

export type HealthConnectionState = 'waking' | 'ready' | 'offline';

export function App() {
  const [currentPage, setCurrentPage] = useState<PageId>('landing');
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthState, setHealthState] = useState<HealthConnectionState>('waking');
  const [savedPlans, setSavedPlans] = useState<PlanResponse[]>(() => loadSavedPlans());
  const [activePlan, setActivePlan] = useState<PlanResponse | null>(() => {
    const plans = loadSavedPlans();
    const activeId = getActivePlanId();
    return plans.find((p) => p.plan_id === activeId) || plans[0] || null;
  });

  const [preset, setPreset] = useState<Partial<EventRequest> | null>(null);
  const [lastRequest, setLastRequest] = useState<EventRequest | null>(null);
  const [liveEvents, setLiveEvents] = useState<ExecutionEvent[]>(
    () => activePlan?.execution_timeline || []
  );
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [runStartedAt, setRunStartedAt] = useState<number | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const pingBackendHealth = useCallback(() => {
    setHealthState('waking');
    checkHealth()
      .then((status) => {
        setHealth(status);
        setHealthState('ready');
      })
      .catch(() => {
        setHealthState('offline');
      });
  }, []);

  useEffect(() => {
    pingBackendHealth();
  }, [pingBackendHealth]);

  const handleStartPlanning = () => {
    setPreset(null);
    setError(null);
    setCurrentPage('create');
  };

  const handleQuickPreset = (p: Partial<EventRequest>) => {
    setPreset(p);
    setError(null);
    setCurrentPage('create');
  };

  const handleGeneratePlan = async (request: EventRequest) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLastRequest(request);
    setError(null);
    setLiveEvents([]);
    setIsRunning(true);
    setRunStartedAt(Date.now());
    setCurrentPage('agents');

    try {
      const result = await generateEventPlanStream(
        request,
        (ev) => {
          setLiveEvents((prev) => [...prev, ev]);
        },
        controller.signal
      );
      setActivePlan(result);
      setLiveEvents(result.execution_timeline);
      const updated = savePlanToStorage(result);
      setSavedPlans(updated);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const message = err instanceof Error ? err.message : 'Failed to generate event plan.';
      setError(message);
    } finally {
      if (abortControllerRef.current === controller) {
        setIsRunning(false);
      }
    }
  };

  const handleInstantDemoRun = () => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    void handleGeneratePlan({
      event_name: 'Campus AI & Cloud Workshop',
      event_type: 'Workshop',
      event_date: d.toISOString().split('T')[0],
      event_start_time: '09:30',
      event_duration_hours: 4,
      total_budget_inr: 20000,
      guest_count: 100,
      event_location: 'Main Seminar Hall',
      food_preferences: 'Veg snacks & tea/coffee',
      event_theme: 'Hands-on Tech',
      mode: 'demo',
    });
  };

  const handleSwitchToDemoMode = () => {
    if (!lastRequest) return;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    void handleGeneratePlan({ ...lastRequest, mode: 'demo' });
  };

  const handleToggleTask = (taskId: string) => {
    if (!activePlan) return;
    const updatedChecklist = activePlan.plan.checklist.map((item) => {
      if (item.id !== taskId) return item;
      const nextStatus: 'Pending' | 'Completed' =
        item.status === 'Completed' ? 'Pending' : 'Completed';
      return { ...item, status: nextStatus };
    });

    const updatedPlan: PlanResponse = {
      ...activePlan,
      plan: {
        ...activePlan.plan,
        checklist: updatedChecklist,
      },
    };
    setActivePlan(updatedPlan);
    setSavedPlans(updateStoredPlan(updatedPlan));
  };

  const handleResetChecklist = () => {
    if (!activePlan) return;
    const updatedChecklist = activePlan.plan.checklist.map((item) => ({
      ...item,
      status: 'Pending' as const,
    }));
    const updatedPlan: PlanResponse = {
      ...activePlan,
      plan: { ...activePlan.plan, checklist: updatedChecklist },
    };
    setActivePlan(updatedPlan);
    setSavedPlans(updateStoredPlan(updatedPlan));
  };

  const handleSelectSavedPlan = (planId: string) => {
    const found = savedPlans.find((p) => p.plan_id === planId);
    if (!found) return;
    setActivePlan(found);
    setActivePlanId(found.plan_id);
    setLiveEvents(found.execution_timeline);
    setCurrentPage('dashboard');
  };

  const handleDeleteSavedPlan = (planId: string) => {
    const remaining = deleteStoredPlan(planId);
    setSavedPlans(remaining);
    const nextActive = remaining[0] || null;
    setActivePlan(nextActive);
    setLiveEvents(nextActive?.execution_timeline || []);
    if (!nextActive && (currentPage === 'dashboard' || currentPage === 'export')) {
      setCurrentPage('create');
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f8fafc] text-slate-900">
      <Navbar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        health={health}
        healthState={healthState}
        activePlan={activePlan}
        savedPlans={savedPlans}
        onSelectSavedPlan={handleSelectSavedPlan}
        onDeleteSavedPlan={handleDeleteSavedPlan}
        isRunning={isRunning}
      />

      <main className="pb-16">
        {currentPage === 'landing' && (
          <LandingPage
            onStartPlanning={handleStartPlanning}
            onQuickPreset={handleQuickPreset}
            onInstantDemo={handleInstantDemoRun}
            healthState={healthState}
            health={health}
            onRetryHealth={pingBackendHealth}
          />
        )}

        {currentPage === 'create' && (
          <EventFormPage
            initialPreset={preset}
            health={health}
            isSubmitting={isRunning}
            serverError={error}
            onSubmit={handleGeneratePlan}
          />
        )}

        {currentPage === 'agents' && (
          <LiveAgentsPage
            events={liveEvents}
            isRunning={isRunning}
            activePlan={activePlan}
            error={error}
            runStartedAt={runStartedAt}
            requestedMode={lastRequest?.mode || 'auto'}
            timeoutThresholdSeconds={health?.timeout_seconds || 30}
            onSwitchToDemoMode={handleSwitchToDemoMode}
            onGoToDashboard={() => setCurrentPage('dashboard')}
            onBackToForm={() => setCurrentPage('create')}
          />
        )}

        {currentPage === 'dashboard' && activePlan && (
          <DashboardPage
            data={activePlan}
            onToggleTask={handleToggleTask}
            onResetChecklist={handleResetChecklist}
            onPlanNew={handleStartPlanning}
            onGoToExport={() => setCurrentPage('export')}
          />
        )}

        {currentPage === 'export' && activePlan && <ExportPage data={activePlan} />}
      </main>
    </div>
  );
}

export default App;
