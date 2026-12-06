import type { CareTask, Observation, ObservationCategory } from "@/services/care-types";

/** Pure, testable rules for task states and the weekly overview. */

export const OBSERVATION_CATEGORIES: ObservationCategory[] = [
  "Memory",
  "Communication",
  "Sleep",
  "Mood",
  "Appetite",
  "Daily activities",
  "Confusion",
  "Other",
];

export type TaskState = "Upcoming" | "Due soon" | "Completed" | "Overdue";

export function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Days from `now` (local calendar) to a YYYY-MM-DD date. Negative = past. */
export function daysUntil(dateKey: string, now: Date = new Date()): number {
  const [y, m, d] = dateKey.split("-").map(Number) as [number, number, number];
  const due = new Date(y, m - 1, d).getTime();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((due - today) / 86_400_000);
}

/** Completed wins; past due = Overdue; today or tomorrow = Due soon; later = Upcoming. */
export function taskState(
  task: Pick<CareTask, "done" | "dueDate">,
  now: Date = new Date(),
): TaskState {
  if (task.done) return "Completed";
  const n = daysUntil(task.dueDate, now);
  if (n < 0) return "Overdue";
  if (n <= 1) return "Due soon";
  return "Upcoming";
}

export function dueLabel(dateKey: string, now: Date = new Date()): string {
  const n = daysUntil(dateKey, now);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  const [y, m, d] = dateKey.split("-").map(Number) as [number, number, number];
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

/** Minimum entries in BOTH periods before frequency changes are described. */
export const MIN_ENTRIES_TO_COMPARE = 3;

export type CategoryCount = { category: ObservationCategory; current: number; previous: number };

export type WeeklySummary = {
  current: Observation[];
  previous: Observation[];
  categories: CategoryCount[];
  canCompare: boolean;
  /** Neutral, count-based sentences only — never interpretations. */
  changes: string[];
  completedTasks: CareTask[];
  pendingTasks: CareTask[];
  toDiscuss: Observation[];
};

const DAY = 86_400_000;

export function weeklySummary(
  observations: Observation[],
  tasks: CareTask[],
  now: Date = new Date(),
): WeeklySummary {
  const t = now.getTime();
  const at = (o: Observation) => new Date(o.occurredAt).getTime();
  const current = observations.filter((o) => at(o) > t - 7 * DAY && at(o) <= t);
  const previous = observations.filter((o) => at(o) > t - 14 * DAY && at(o) <= t - 7 * DAY);

  const categories: CategoryCount[] = OBSERVATION_CATEGORIES.map((category) => ({
    category,
    current: current.filter((o) => o.category === category).length,
    previous: previous.filter((o) => o.category === category).length,
  })).filter((c) => c.current > 0 || c.previous > 0);

  const canCompare =
    current.length >= MIN_ENTRIES_TO_COMPARE && previous.length >= MIN_ENTRIES_TO_COMPARE;
  const changes: string[] = [];
  if (canCompare) {
    for (const c of categories) {
      if (c.current === c.previous) continue;
      const label = c.category.toLowerCase();
      const word = c.current > c.previous ? "more" : "fewer";
      changes.push(
        `You recorded ${word} ${label}-related observations this week (${c.current}) than the week before (${c.previous}).`,
      );
    }
  }

  const completedTasks = tasks.filter(
    (x) => x.done && x.completedAt && new Date(x.completedAt).getTime() > t - 7 * DAY,
  );
  const pendingTasks = tasks.filter((x) => !x.done);
  const toDiscuss = observations.filter((o) => o.forAppointment);

  return {
    current,
    previous,
    categories,
    canCompare,
    changes,
    completedTasks,
    pendingTasks,
    toDiscuss,
  };
}

/** Private handover notes are only visible to their author. UI-side only — the backend must enforce this too. */
export function visibleHandovers<T extends { author: string; visibility: "shared" | "private" }>(
  notes: T[],
  viewer: string,
): T[] {
  return notes.filter((n) => n.visibility === "shared" || n.author === viewer);
}
