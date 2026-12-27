import type { Plan } from "./schema";

const KEY = "plainrx.plan.v1";
const KEEP_DAYS = 90;

export interface Saved {
  plan: Plan;
  done: Record<string, boolean>;
  savedAt: number;
}

/** Only called after the patient turns on "Save on this device". */
export function savePlan(plan: Plan, done: Record<string, boolean>, savedAt: number): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify({ plan, done, savedAt } satisfies Saved));
    return true;
  } catch {
    return false;
  }
}

export function loadPlan(now = Date.now()): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    if (!saved?.plan?.medicines || now - saved.savedAt > KEEP_DAYS * 86_400_000) {
      localStorage.removeItem(KEY);
      return null;
    }
    return saved;
  } catch {
    return null;
  }
}

export function deletePlan(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage is blocked, so there is nothing saved.
  }
}
