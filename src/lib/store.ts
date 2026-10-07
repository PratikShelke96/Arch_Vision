// Local persistence layer (browser storage). Shape mirrors the planned Cloud tables
// (floor_plans, saved_plans, projects, project_plans, analytics_events) so it can be swapped later.
import { useSyncExternalStore } from "react";
import { sampleLibrary } from "./plan/library";
import type { FloorPlan } from "./plan/types";

export interface Project {
  id: string;
  name: string;
  client: string;
  location: string;
  notes: string;
  planIds: string[];
  createdAt: string;
}

export interface AnalyticsEvent {
  type: "plan_view" | "plan_generate" | "plan_save" | "recommend" | "search" | "plan_edit" | "export" | "compare";
  planId?: string;
  meta?: Record<string, string | number>;
  at: string;
}

export interface Settings {
  unit: "ft" | "m";
  showFurniture: boolean;
  showDimensions: boolean;
}

interface State {
  plans: FloorPlan[];
  saved: string[];
  projects: Project[];
  events: AnalyticsEvent[];
  compare: string[];
  settings: Settings;
}

const KEY = "planforge.v1";
const EMPTY: State = {
  plans: [],
  saved: [],
  projects: [],
  events: [],
  compare: [],
  settings: { unit: "ft", showFurniture: true, showDimensions: true },
};

let state: State = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...EMPTY, ...JSON.parse(raw) };
  } catch {
    state = EMPTY;
  }
}

function set(fn: (s: State) => State) {
  load();
  state = fn(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* quota */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  load();
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return sel(state);
    },
    () => sel(EMPTY),
  );
}

export function useAllPlans(): FloorPlan[] {
  const user = useStore((s) => s.plans);
  return user.length ? [...user, ...sampleLibrary()] : sampleLibrary();
}

export function findPlan(id: string): FloorPlan | undefined {
  load();
  return state.plans.find((p) => p.id === id) ?? sampleLibrary().find((p) => p.id === id);
}

export function usePlan(id: string): FloorPlan | undefined {
  const user = useStore((s) => s.plans);
  return user.find((p) => p.id === id) ?? sampleLibrary().find((p) => p.id === id);
}

export const actions = {
  track(e: Omit<AnalyticsEvent, "at">) {
    set((s) => ({ ...s, events: [...s.events.slice(-1999), { ...e, at: new Date().toISOString() }] }));
  },
  addPlan(p: FloorPlan) {
    set((s) => ({ ...s, plans: [p, ...s.plans.filter((x) => x.id !== p.id)] }));
  },
  deletePlan(id: string) {
    set((s) => ({
      ...s,
      plans: s.plans.filter((p) => p.id !== id),
      saved: s.saved.filter((x) => x !== id),
      compare: s.compare.filter((x) => x !== id),
      projects: s.projects.map((p) => ({ ...p, planIds: p.planIds.filter((x) => x !== id) })),
    }));
  },
  toggleSaved(id: string) {
    set((s) => ({ ...s, saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [id, ...s.saved] }));
  },
  toggleCompare(id: string) {
    set((s) => ({
      ...s,
      compare: s.compare.includes(id) ? s.compare.filter((x) => x !== id) : [...s.compare, id].slice(-3),
    }));
  },
  clearCompare() {
    set((s) => ({ ...s, compare: [] }));
  },
  createProject(p: Omit<Project, "id" | "createdAt" | "planIds">) {
    const proj: Project = { ...p, id: `PRJ-${Date.now().toString(36).toUpperCase()}`, createdAt: new Date().toISOString(), planIds: [] };
    set((s) => ({ ...s, projects: [proj, ...s.projects] }));
    return proj;
  },
  updateProject(id: string, patch: Partial<Project>) {
    set((s) => ({ ...s, projects: s.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
  },
  deleteProject(id: string) {
    set((s) => ({ ...s, projects: s.projects.filter((p) => p.id !== id) }));
  },
  addToProject(projectId: string, planId: string) {
    set((s) => ({
      ...s,
      projects: s.projects.map((p) =>
        p.id === projectId && !p.planIds.includes(planId) ? { ...p, planIds: [...p.planIds, planId] } : p,
      ),
    }));
  },
  updateSettings(patch: Partial<Settings>) {
    set((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  },
  resetAll() {
    set(() => EMPTY);
  },
  exportData() {
    load();
    return JSON.stringify(state, null, 2);
  },
};
