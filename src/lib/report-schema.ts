import type { Json } from "@/integrations/supabase/types";
import type { Indicator, Portfolio, Project } from "./metrics";

export type ReportType = "donor" | "narrative" | "dashboard";
export interface Section {
  key: string;
  title: string;
  body: string;
}

const TITLES = {
  executive_summary: "Executive summary",
  background: "Project background",
  objectives: "Objectives",
  activities: "Activities implemented",
  results: "Results and achievements",
  challenges: "Challenges",
  analysis: "Statistical analysis",
  recommendations: "Recommendations",
  conclusion: "Conclusion",
} as const;
export type SectionKey = keyof typeof TITLES;
const ALL = Object.keys(TITLES) as SectionKey[];
export const sectionTitle = (k: SectionKey) => TITLES[k];
export const sectionKeys = (type: ReportType): SectionKey[] =>
  type === "dashboard"
    ? ["executive_summary", "results", "analysis", "recommendations", "conclusion"]
    : ALL;

export const REPORT_TYPES: { value: ReportType; title: string; text: string }[] = [
  { value: "donor", title: "Donor report", text: "All nine sections in a clear, formal tone." },
  {
    value: "narrative",
    title: "Narrative report",
    text: "A longer account with the statistics explained.",
  },
  {
    value: "dashboard",
    title: "Visual report",
    text: "Charts first, with short notes beside them.",
  },
];

export interface DatasetStats {
  dataset: string;
  rows: number;
  columns: {
    name: string;
    type: string;
    summary: Record<string, number | null> | { value: string; count: number }[];
  }[];
}
export interface ReportStats {
  organization: string;
  generated_at: string;
  project: Pick<
    Project,
    | "name"
    | "code"
    | "description"
    | "objectives"
    | "challenges"
    | "sector"
    | "donor"
    | "location"
    | "status"
    | "start_date"
    | "end_date"
    | "budget"
    | "currency"
    | "spent"
    | "progress"
    | "activities_total"
    | "activities_done"
    | "is_sample"
  >;
  indicators: (Pick<
    Indicator,
    "name" | "unit" | "baseline" | "target" | "aggregation" | "value" | "readings"
  > & { achievement: number | null })[];
  activities: {
    title: string;
    status: string;
    progress: number;
    due_date: string | null;
    responsible: string | null;
    notes: string | null;
  }[];
  spend_by_month: Portfolio["spend_by_month"];
  spend_by_category: Portfolio["spend_by_category"];
  datasets: DatasetStats[];
}

export const readSections = (v: Json): Section[] =>
  (Array.isArray(v) ? v : []) as unknown as Section[];
export const readStats = (v: Json) => v as unknown as ReportStats;
