import { useCallback, useEffect, useState } from 'react';
import type { PlanTaskId } from './content';

/** The support person's own plan: kept on their phone, separate from the mother's data. */
export type PartnerPlan = {
  done: Partial<Record<PlanTaskId, boolean>>;
  /** ISO date (yyyy-mm-dd) when today's way to help was marked done. */
  helpedOn: string;
  driver: string;
  driverPhone: string;
  saved: string;
  goal: string;
  bag: Record<string, boolean>;
  alerts: boolean;
  weekly: boolean;
};

const EMPTY: PartnerPlan = { done: {}, helpedOn: '', driver: '', driverPhone: '', saved: '', goal: '50000', bag: {}, alerts: true, weekly: true };

const keyFor = (id: string) => `neema:partner-plan:${id}`;

function read(id: string): PartnerPlan {
  try {
    const raw = window.localStorage.getItem(keyFor(id));
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

/** Plan state for one support person, saved on the device as it changes. */
export function usePartnerPlan(id: string) {
  const [plan, setPlan] = useState<PartnerPlan>(() => read(id));
  useEffect(() => setPlan(read(id)), [id]);
  useEffect(() => {
    try { window.localStorage.setItem(keyFor(id), JSON.stringify(plan)); } catch { /* storage full or blocked */ }
  }, [id, plan]);
  const update = useCallback((patch: Partial<PartnerPlan>) => setPlan((p) => ({ ...p, ...patch })), []);
  const toggleTask = useCallback((task: PlanTaskId) => setPlan((p) => ({ ...p, done: { ...p.done, [task]: !p.done[task] } })), []);
  return { plan, update, toggleTask };
}

export const today = () => new Date().toISOString().slice(0, 10);
