import { day, label, money, num } from "./format";
import { averageAchievement, budgetUsed, timeElapsed } from "./metrics";
import type { ReportStats, SectionKey } from "./report-schema";

const list = (items: string[], empty: string) =>
  items.length ? items.map((i) => `- ${i}`).join("\n") : empty;

/** Template text filled with the project's recorded figures. Used in demo mode, with no AI. */
export function demoSections(s: ReportStats): Record<SectionKey, string> {
  const p = s.project;
  const score = averageAchievement(s.indicators);
  const used = budgetUsed(p);
  const behind = s.indicators.filter((i) => i.achievement !== null && i.achievement < 60);
  const late = s.activities.filter((a) => a.status === "delayed");
  return {
    executive_summary: `${p.name} is ${label(p.status).toLowerCase()}. ${p.activities_done} of ${p.activities_total} activities are complete and average activity progress is ${p.progress}%.\n\nThe project has spent ${money(p.spent, p.currency)} of ${money(p.budget, p.currency)} (${used}%).${score === null ? "" : ` On average, indicators have reached ${score}% of their targets.`}`,
    background: `${p.description || "No project description has been recorded."}\n\nThe project runs from ${day(p.start_date)} to ${day(p.end_date)}${p.location ? ` in ${p.location}` : ""}.${p.donor ? ` It is funded by ${p.donor}.` : ""}`,
    objectives: list(p.objectives, "No objectives have been recorded."),
    activities: list(
      s.activities.map(
        (a) => `${a.title}: ${label(a.status).toLowerCase()}, ${a.progress}% complete`,
      ),
      "No activities have been recorded.",
    ),
    results: list(
      s.indicators.map(
        (i) =>
          `${i.name}: ${num(i.value)}${i.value === null ? "" : ` ${i.unit}`} against a target of ${num(i.target)} ${i.unit}${i.achievement === null ? "" : ` (${i.achievement}% achieved)`}`,
      ),
      "No indicators have been recorded.",
    ),
    challenges: p.challenges || "No challenges have been recorded.",
    analysis: `At the time of this report, ${timeElapsed(p, new Date(s.generated_at))}% of the project period had passed, compared with ${p.progress}% activity progress and ${used}% of the budget spent.\n\n${list(
      s.datasets.map(
        (d) => `${d.dataset}: ${num(d.rows)} records across ${d.columns.length} fields`,
      ),
      "No datasets are attached to this project.",
    )}`,
    recommendations: list(
      [
        ...behind.map(
          (i) => `Review the plan for "${i.name}", now at ${i.achievement}% of target.`,
        ),
        ...late.map((a) => `Agree a new completion date for "${a.title}".`),
        ...(used > 100 ? ["Review spending, which is above the approved budget."] : []),
      ],
      "Continue the current plan and keep indicator readings up to date.",
    ),
    conclusion: `The recorded data shows ${p.progress}% activity progress${score === null ? "" : ` and ${score}% average indicator achievement`}. The team should confirm these figures before sharing this report.`,
  };
}
