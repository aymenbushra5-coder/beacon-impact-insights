export const num = (n: number | null | undefined, digits = 1) =>
  n == null ? "No data" : new Intl.NumberFormat("en", { maximumFractionDigits: digits }).format(n);

export const money = (n: number, currency = "USD", compact = false) =>
  new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: compact ? 1 : 0,
    notation: compact ? "compact" : "standard",
  }).format(n);

export const day = (iso: string | null | undefined) =>
  iso
    ? new Intl.DateTimeFormat("en", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(iso))
    : "No date";

export const month = (ym: string) =>
  new Intl.DateTimeFormat("en", { month: "short", year: "2-digit", timeZone: "UTC" }).format(
    new Date(`${ym}-01`),
  );

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "export";

export const LABELS: Record<string, string> = {
  planning: "Planning",
  active: "Active",
  on_hold: "On hold",
  completed: "Completed",
  not_started: "Not started",
  in_progress: "In progress",
  done: "Done",
  delayed: "Delayed",
  on_track: "On track",
  watch: "Watch",
  at_risk: "At risk",
  draft: "Draft",
  final: "Final",
  owner: "Owner",
  admin: "Admin",
  member: "Member",
  donor: "Donor report",
  narrative: "Narrative report",
  dashboard: "Visual report",
  sum: "Total",
  average: "Average",
  latest: "Latest value",
  count: "Count",
};
export const label = (key: string) => LABELS[key] ?? key;
export const options = (...keys: string[]) => keys.map((k) => ({ value: k, label: label(k) }));

export const errorText = (e: unknown) =>
  e instanceof Error
    ? e.message
    : typeof e === "object" && e && "message" in e
      ? String(e.message)
      : "Something went wrong. Please try again.";
