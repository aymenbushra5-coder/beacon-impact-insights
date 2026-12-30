import type { Tables } from "@/integrations/supabase/types";

export interface Reading {
  date: string;
  value: number;
}
export type Project = Tables<"projects"> & {
  spent: number;
  activities_total: number;
  activities_done: number;
  progress: number;
};
export type Indicator = Tables<"indicators"> & { value: number | null; readings: Reading[] };
export interface Portfolio {
  projects: Project[];
  indicators: Indicator[];
  spend_by_month: { month: string; currency: string; amount: number }[];
  spend_by_category: { label: string; currency: string; amount: number }[];
}

/** Share of the distance from baseline to target covered so far, for rising and falling targets. */
export function achievement(i: {
  value: number | null;
  baseline: number;
  target: number;
}): number | null {
  if (i.value === null || i.target === i.baseline) return null;
  return Math.max(0, Math.round(((i.value - i.baseline) / (i.target - i.baseline)) * 100));
}

/** Average achievement, with each indicator capped at 100 so one overshoot cannot hide a miss. */
export function averageAchievement(items: Parameters<typeof achievement>[0][]): number | null {
  const scores = items.map(achievement).filter((s): s is number => s !== null);
  if (!scores.length) return null;
  return Math.round(scores.reduce((a, b) => a + Math.min(100, b), 0) / scores.length);
}

export function timeElapsed(
  p: { start_date: string; end_date: string },
  today = new Date(),
): number {
  const start = Date.parse(p.start_date);
  const end = Date.parse(p.end_date) + 86_400_000;
  return Math.round(Math.min(1, Math.max(0, (today.getTime() - start) / (end - start))) * 100);
}

export const budgetUsed = (p: { spent: number; budget: number }) =>
  p.budget > 0 ? Math.round((p.spent / p.budget) * 100) : 0;

export type Health = "on_track" | "watch" | "at_risk" | "completed" | "not_started";

export function projectHealth(
  p: Pick<Project, "status" | "start_date" | "end_date" | "progress" | "spent" | "budget">,
  today = new Date(),
): Health {
  if (p.status === "completed") return "completed";
  if (p.status === "planning") return "not_started";
  const behind = timeElapsed(p, today) - p.progress;
  if (behind > 20 || (p.budget > 0 && p.spent > p.budget)) return "at_risk";
  return behind > 10 ? "watch" : "on_track";
}

/** Points for a trend line. Cumulative indicators add up; the rest show each reading. */
export function trend(i: Pick<Indicator, "aggregation" | "readings">): Reading[] {
  if (i.aggregation !== "sum") return i.readings;
  let total = 0;
  return i.readings.map((r) => ({ date: r.date, value: (total += r.value) }));
}

/** Currencies in use, most projects first. Amounts in different currencies are never added up. */
export function currencies(projects: Pick<Project, "currency">[]): string[] {
  const count = new Map<string, number>();
  for (const p of projects) count.set(p.currency, (count.get(p.currency) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c]) => c);
}
