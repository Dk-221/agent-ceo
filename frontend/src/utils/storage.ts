import { PlanResponse } from '../types/event';

const STORAGE_KEY = 'agent_ceo_saved_plans_v1';
const ACTIVE_PLAN_KEY = 'agent_ceo_active_plan_id_v1';

export function loadSavedPlans(): PlanResponse[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePlanToStorage(plan: PlanResponse): PlanResponse[] {
  const existing = loadSavedPlans().filter((p) => p.plan_id !== plan.plan_id);
  const updated = [plan, ...existing].slice(0, 15);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    localStorage.setItem(ACTIVE_PLAN_KEY, plan.plan_id);
  } catch {
    // ignore storage quota errors
  }
  return updated;
}

export function updateStoredPlan(updatedPlan: PlanResponse): PlanResponse[] {
  const plans = loadSavedPlans();
  const next = plans.map((p) => (p.plan_id === updatedPlan.plan_id ? updatedPlan : p));
  if (!next.some((p) => p.plan_id === updatedPlan.plan_id)) {
    next.unshift(updatedPlan);
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function getActivePlanId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PLAN_KEY);
  } catch {
    return null;
  }
}

export function setActivePlanId(planId: string): void {
  try {
    localStorage.setItem(ACTIVE_PLAN_KEY, planId);
  } catch {
    // ignore
  }
}

export function deleteStoredPlan(planId: string): PlanResponse[] {
  const remaining = loadSavedPlans().filter((p) => p.plan_id !== planId);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
    if (remaining.length > 0) {
      localStorage.setItem(ACTIVE_PLAN_KEY, remaining[0].plan_id);
    } else {
      localStorage.removeItem(ACTIVE_PLAN_KEY);
    }
  } catch {
    // ignore
  }
  return remaining;
}
