import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { Tables } from "@/integrations/supabase/types";
import { fileUrl, type Branding } from "@/lib/export";
import { day, label, money, month, num } from "@/lib/format";
import { averageAchievement, budgetUsed, trend } from "@/lib/metrics";
import { readSections, readStats, type ReportStats, type Section } from "@/lib/report-schema";
import { Stats, Status } from "./bits";
import { Bars, Lines, Pies } from "./charts";

function Body({ text }: { text: string }) {
  const blocks: { list: boolean; lines: string[] }[] = [];
  for (const line of text.split(/\n+/).filter((l) => l.trim())) {
    const list = /^\s*[-*]\s+/.test(line);
    const last = blocks.at(-1);
    const clean = line.replace(/^\s*[-*]\s+/, "");
    if (list && last?.list) last.lines.push(clean);
    else blocks.push({ list, lines: [clean] });
  }
  return (
    <div className="max-w-[70ch] space-y-3 leading-relaxed">
      {blocks.map((b, i) =>
        b.list ? (
          <ul key={i} className="list-disc space-y-1.5 pl-5">
            {b.lines.map((l, n) => (
              <li key={n}>{l}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{b.lines[0]}</p>
        ),
      )}
    </div>
  );
}

function Figure({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 text-sm font-medium text-muted-foreground">{title}</figcaption>
      {children}
    </figure>
  );
}

function Evidence({ section, stats, color }: { section: string; stats: ReportStats; color: string }) {
  const { currency } = stats.project;
  if (section === "activities" && stats.activities.length)
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-48 pl-0">Activity</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Progress</TableHead>
            <TableHead>Due</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {stats.activities.map((a, i) => (
            <TableRow key={i}>
              <TableCell className="pl-0">{a.title}</TableCell>
              <TableCell>
                <Status value={a.status} />
              </TableCell>
              <TableCell className="text-right">{a.progress}%</TableCell>
              <TableCell className="whitespace-nowrap">{day(a.due_date)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  if (section === "results" && stats.indicators.length)
    return (
      <>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-48 pl-0">Indicator</TableHead>
              <TableHead className="text-right">Baseline</TableHead>
              <TableHead className="text-right">Target</TableHead>
              <TableHead className="text-right">Current</TableHead>
              <TableHead className="text-right">Achieved</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stats.indicators.map((i, n) => (
              <TableRow key={n}>
                <TableCell className="pl-0">
                  {i.name}
                  {i.unit && <span className="text-muted-foreground"> ({i.unit})</span>}
                </TableCell>
                <TableCell className="text-right">{num(i.baseline)}</TableCell>
                <TableCell className="text-right">{num(i.target)}</TableCell>
                <TableCell className="text-right">{num(i.value)}</TableCell>
                <TableCell className="text-right font-medium">
                  {i.achievement === null ? "No data" : `${i.achievement}%`}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Figure title="Indicator achievement, % of target">
          <Bars
            accent={color}
            name="Achieved"
            fmt={(n) => `${n}%`}
            data={stats.indicators.flatMap((i) =>
              i.achievement === null ? [] : { label: i.name, value: i.achievement },
            )}
          />
        </Figure>
      </>
    );
  if (section === "analysis") {
    const best = [...stats.indicators].sort((a, b) => b.readings.length - a.readings.length)[0];
    return (
      <>
        <div className="grid gap-8 md:grid-cols-2">
          <Figure title="Spending by month">
            <Lines
              accent={color}
              name="Spent"
              fmt={(n) => money(n, currency)}
              data={stats.spend_by_month.map((m) => ({ label: month(m.month), value: m.amount }))}
            />
          </Figure>
          <Figure title="Spending by category">
            <Pies
              fmt={(n) => money(n, currency)}
              data={stats.spend_by_category.map((c) => ({ label: c.label, value: c.amount }))}
            />
          </Figure>
        </div>
        {best && best.readings.length > 1 && (
          <Figure title={`Trend: ${best.name}`}>
            <Lines
              accent={color}
              data={trend(best).map((r) => ({ label: day(r.date), value: r.value }))}
            />
          </Figure>
        )}
        {stats.datasets.map((d) => {
          const cols = d.columns.filter((c) => c.type === "number" && !Array.isArray(c.summary));
          if (!cols.length) return null;
          return (
            <Figure key={d.dataset} title={`${d.dataset}: ${num(d.rows)} records`}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-0">Field</TableHead>
                    {["Mean", "Median", "Min", "Max", "Std. dev."].map((h) => (
                      <TableHead key={h} className="text-right">
                        {h}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cols.map((c) => {
                    const v = c.summary as Record<string, number | null>;
                    return (
                      <TableRow key={c.name}>
                        <TableCell className="pl-0">{c.name}</TableCell>
                        {["mean", "median", "min", "max", "std_dev"].map((k) => (
                          <TableCell key={k} className="text-right">
                            {num(v[k], 2)}
                          </TableCell>
                        ))}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Figure>
          );
        })}
      </>
    );
  }
  return null;
}

export function ReportView({
  report,
  brand,
  onSave,
}: {
  report: Tables<"reports">;
  brand: Branding;
  onSave: (sections: Section[]) => Promise<boolean>;
}) {
  const stats = readStats(report.stats);
  const sections = readSections(report.sections);
  const p = stats.project;
  const score = averageAchievement(stats.indicators);
  const [editing, setEditing] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const { data: logo } = useQuery({
    queryKey: ["logo", brand.logoPath],
    queryFn: () => fileUrl(brand.logoPath ?? ""),
    enabled: !!brand.logoPath,
    staleTime: 30 * 60_000,
  });
  return (
    <article className="report-sheet rounded-md border bg-card px-5 py-7 sm:px-10 sm:py-10">
      <header className="border-b-2 pb-6" style={{ borderColor: brand.color }}>
        {logo && <img src={logo} alt="" className="mb-5 h-12 max-w-48 object-contain object-left" />}
        <p className="text-sm font-medium" style={{ color: brand.color }}>
          {stats.organization}, {label(report.report_type).toLowerCase()}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{report.title}</h1>
        {report.is_demo && (
          <p className="mt-3 text-sm font-medium text-warning">
            Demo content: template text filled with project data, not written by AI.
          </p>
        )}
        {p.is_sample && (
          <p className="mt-1 text-sm text-warning">
            Based on a sample project with example data.
          </p>
        )}
        <dl className="mt-5 grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
          {[
            ["Donor", p.donor || "Not recorded"],
            ["Location", p.location || "Not recorded"],
            ["Project period", `${day(p.start_date)} to ${day(p.end_date)}`],
            ["Report date", day(stats.generated_at)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </header>
      <div className="py-7">
        <Stats
          items={[
            { label: "Activity progress", value: `${p.progress}%` },
            { label: "Indicator achievement", value: score === null ? "No data" : `${score}%` },
            {
              label: "Budget used",
              value: `${budgetUsed(p)}%`,
              note: `of ${money(p.budget, p.currency)}`,
            },
            {
              label: "Activities complete",
              value: `${p.activities_done} of ${p.activities_total}`,
            },
          ]}
        />
      </div>
      <div className="space-y-10">
        {sections.map((s) => (
          <section key={s.key} aria-label={s.title} className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-semibold tracking-tight" style={{ color: brand.color }}>
                {s.title}
              </h2>
              {editing !== s.key && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="no-print"
                  aria-label={`Edit ${s.title}`}
                  disabled={editing !== null}
                  onClick={() => {
                    setEditing(s.key);
                    setText(s.body);
                  }}
                >
                  Edit
                </Button>
              )}
            </div>
            {editing === s.key ? (
              <form
                className="space-y-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  const saved = await onSave(
                    sections.map((x) => (x.key === s.key ? { ...x, body: text.trim() } : x)),
                  );
                  setBusy(false);
                  if (saved) setEditing(null);
                }}
              >
                <Textarea
                  autoFocus
                  aria-label={s.title}
                  rows={Math.min(18, Math.max(6, Math.ceil(text.length / 80)))}
                  maxLength={12000}
                  required
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Leave a blank line between paragraphs. Start list items with a dash.
                </p>
                <div className="flex gap-2">
                  <Button size="sm" disabled={busy}>
                    {busy ? "Saving…" : "Save section"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setEditing(null)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <Body text={s.body} />
            )}
            <Evidence section={s.key} stats={stats} color={brand.color} />
          </section>
        ))}
      </div>
      <footer className="mt-10 border-t pt-4 text-xs text-muted-foreground">
        {report.is_demo && "Demo content. "}
        {brand.footer || stats.organization}
      </footer>
    </article>
  );
}
