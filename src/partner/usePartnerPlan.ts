import { useCallback, useEffect, useMemo, useState } from 'react';
import { defaultChecklist } from '@/data/pregnancyData';
import { PLAN_TASKS } from './content';

export type PlanTask = { id: string; title: string; week: number };
export type BagItem = { id: string; name: string };

/** The support person's own plan: kept on their phone, separate from the mother's data. */
export type PartnerPlan = {
  /** Ticked plan steps, by id. */
  done: Record<string, boolean>;
  /** Their own list of steps. Missing until they first change it: then the starter list is used. */
  tasks?: PlanTask[];
  /** ISO date (yyyy-mm-dd) when today's way to help was marked done. */
  helpedOn: string;
  driver: string;
  driverPhone: string;
  saved: string;
  goal: string;
  /** Packed hospital-bag items, by id. */
  bag: Record<string, boolean>;
  /** Their own hospital-bag list. Missing until they first change it. */
  bagItems?: BagItem[];
  alerts: boolean;
  weekly: boolean;
  /** Her WhatsApp number, international digits only (e.g. 237677123456). Kept on this phone. */
  herWhatsApp?: string;
};

export const STARTER_TASKS: PlanTask[] = PLAN_TASKS.map((t) => ({ id: t.id, title: t.title, week: t.week }));
export const STARTER_BAG: BagItem[] = defaultChecklist.filter((i) => i.category === 'hospital-bag').map((i) => ({ id: i.id, name: i.name }));

export const TITLE_MAX = 80;
export const clampWeek = (w: number) => Math.min(42, Math.max(1, Math.round(Number.isFinite(w) ? w : 1)));

const EMPTY: PartnerPlan = { done: {}, helpedOn: '', driver: '', driverPhone: '', saved: '', goal: '50000', bag: {}, alerts: true, weekly: true };

const keyFor = (id: string) => `neema:partner-plan:${id}`;
const newId = () => `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const clean = (s: string) => s.trim().replace(/\s+/g, ' ').slice(0, TITLE_MAX);

function read(id: string): PartnerPlan {
  try {
    const raw = window.localStorage.getItem(keyFor(id));
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

/** Something removed, kept so it can be put back with Undo. */
export type Removed<T> = { item: T; index: number; done: boolean };

/** Plan state for one support person, saved on the device as it changes. */
export function usePartnerPlan(id: string) {
  const [plan, setPlan] = useState<PartnerPlan>(() => read(id));
  useEffect(() => setPlan(read(id)), [id]);
  useEffect(() => {
    try { window.localStorage.setItem(keyFor(id), JSON.stringify(plan)); } catch { /* storage full or blocked */ }
  }, [id, plan]);

  /** Steps in week order (their own list, or the starter list). */
  const tasks = useMemo(() => [...(plan.tasks ?? STARTER_TASKS)].sort((a, b) => a.week - b.week), [plan.tasks]);
  const bagItems = plan.bagItems ?? STARTER_BAG;

  const update = useCallback((patch: Partial<PartnerPlan>) => setPlan((p) => ({ ...p, ...patch })), []);

  // Plan steps
  const toggleTask = useCallback((taskId: string) => setPlan((p) => ({ ...p, done: { ...p.done, [taskId]: !p.done[taskId] } })), []);
  const addTask = useCallback((title: string, week: number) => setPlan((p) => ({
    ...p, tasks: [...(p.tasks ?? STARTER_TASKS), { id: newId(), title: clean(title), week: clampWeek(week) }],
  })), []);
  const editTask = useCallback((taskId: string, title: string, week: number) => setPlan((p) => ({
    ...p, tasks: (p.tasks ?? STARTER_TASKS).map((t) => t.id === taskId ? { ...t, title: clean(title), week: clampWeek(week) } : t),
  })), []);
  const deleteTask = useCallback((taskId: string): Removed<PlanTask> | null => {
    const list = plan.tasks ?? STARTER_TASKS;
    const index = list.findIndex((t) => t.id === taskId);
    if (index < 0) return null;
    const removed = { item: list[index], index, done: !!plan.done[taskId] };
    setPlan((p) => {
      const done = { ...p.done };
      delete done[taskId];
      return { ...p, tasks: (p.tasks ?? STARTER_TASKS).filter((t) => t.id !== taskId), done };
    });
    return removed;
  }, [plan.tasks, plan.done]);
  const restoreTask = useCallback((r: Removed<PlanTask>) => setPlan((p) => {
    const list = [...(p.tasks ?? STARTER_TASKS)];
    list.splice(Math.min(r.index, list.length), 0, r.item);
    return { ...p, tasks: list, done: { ...p.done, [r.item.id]: r.done } };
  }), []);

  // Hospital bag
  const toggleBag = useCallback((itemId: string) => setPlan((p) => ({ ...p, bag: { ...p.bag, [itemId]: !p.bag[itemId] } })), []);
  const addBagItem = useCallback((name: string) => setPlan((p) => ({
    ...p, bagItems: [...(p.bagItems ?? STARTER_BAG), { id: newId(), name: clean(name) }],
  })), []);
  const editBagItem = useCallback((itemId: string, name: string) => setPlan((p) => ({
    ...p, bagItems: (p.bagItems ?? STARTER_BAG).map((i) => i.id === itemId ? { ...i, name: clean(name) } : i),
  })), []);
  const deleteBagItem = useCallback((itemId: string): Removed<BagItem> | null => {
    const list = plan.bagItems ?? STARTER_BAG;
    const index = list.findIndex((i) => i.id === itemId);
    if (index < 0) return null;
    const removed = { item: list[index], index, done: !!plan.bag[itemId] };
    setPlan((p) => {
      const bag = { ...p.bag };
      delete bag[itemId];
      return { ...p, bagItems: (p.bagItems ?? STARTER_BAG).filter((i) => i.id !== itemId), bag };
    });
    return removed;
  }, [plan.bagItems, plan.bag]);
  const restoreBagItem = useCallback((r: Removed<BagItem>) => setPlan((p) => {
    const list = [...(p.bagItems ?? STARTER_BAG)];
    list.splice(Math.min(r.index, list.length), 0, r.item);
    return { ...p, bagItems: list, bag: { ...p.bag, [r.item.id]: r.done } };
  }), []);

  return {
    plan, update, tasks, bagItems,
    toggleTask, addTask, editTask, deleteTask, restoreTask,
    toggleBag, addBagItem, editBagItem, deleteBagItem, restoreBagItem,
  };
}

export const today = () => new Date().toISOString().slice(0, 10);
