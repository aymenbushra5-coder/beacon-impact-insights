import { useSuspenseQueries } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, Plus } from "lucide-react";
import { useState } from "react";
import {
  DemoTag,
  Empty,
  Meter,
  PageError,
  PageHeader,
  Pick,
  SampleTag,
  Section,
  Stats,
  Status,
} from "@/components/app/bits";
import { Bars, Lines, Pies } from "@/components/app/charts";
import { GenerateDialog } from "@/components/app/generate-dialog";
import { ProjectDialog } from "@/components/app/project-form";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { portfolioQuery, reportsQuery, upcomingQuery } from "@/lib/data";
import { day, label, money, month } from "@/lib/format";
import {
  achievement,
  averageAchievement,
  budgetUsed,
  currencies,
  projectHealth,
} from "@/lib/metrics";
import { appHead, useOrg } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => appHead("Dashboard"),
  errorComponent: PageError,
  component: Dashboard,
});

function Dashboard() {
  const { org, orgId } = useOrg();
  const [{ data }, { data: reports }, { data: upcoming }] = useSuspenseQueries({
    queries: [portfolioQuery(orgId), reportsQuery(orgId), upcomingQuery(orgId)],
  });
  const { projects, indicators } = data;
  const used = currencies(projects);
  const [wanted, setCurrency] = useState("");
  const currency = used.includes(wanted) ? wanted : (used[0] ?? "USD");
  const inCurrency = projects.filter((p) => p.currency === currency);
  const budget = inCurrency.reduce((a, p) => a + p.budget, 0);
  const spent = inCurrency.reduce((a, p) => a + p.spent, 0);
  const score = averageAchievement(indicators);
  const count = (s: string) => projects.filter((p) => p.status === s).length;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <PageHeader title="Dashboard" text={org.name}>
        <GenerateDialog
          trigger={(open) => (
            <Button variant="outline" onClick={open} disabled={!projects.length}>
              <FileText /> Generate report
            </Button>
          )}
        />
        <ProjectDialog
          trigger={(open) => (
            <Button onClick={open}>
              <Plus /> New project
            </Button>
          )}
        />
      </PageHeader>
      {!projects.length ? (
        <Empty
          title="No projects yet"
          text="Create your first project to see its progress, budget and indicators here."
        />
      ) : (
        <div className="space-y-10">
          {projects.every((p) => p.is_sample) && (
            <p className="rounded-md bg-secondary px-4 py-3 text-sm">
              You are looking at sample projects with example figures. Try anything you like, then
              create your own project.
            </p>
          )}
          <Stats
            items={[
              { label: "Total projects", value: projects.length },
              { label: "Active", value: count("active") },
              { label: "Completed", value: count("completed") },
              {
                label: "Indicator achievement",
                value: score === null ? "No data" : `${score}%`,
                note: `${indicators.length} indicators`,
              },
              {
                label: "Budget used",
                value: `${budgetUsed({ spent, budget })}%`,
                note: `${money(spent, currency, true)} of ${money(budget, currency, true)}`,
              },
            ]}
          />
          {used.length > 1 && (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-muted-foreground">Money figures in</span>
              <Pick
                label="Currency"
                value={currency}
                onChange={setCurrency}
                items={used.map((c) => ({ value: c, label: c }))}
                className="w-24"
              />
            </div>
          )}
          <Section title="Project performance">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-52 pl-0">Project</TableHead>
                  <TableHead>Health</TableHead>
                  <TableHead>Activity progress</TableHead>
                  <TableHead>Indicators</TableHead>
                  <TableHead className="pr-0">Budget used</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.slice(0, 8).map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="py-3 pl-0">
                      <Link
                        to="/projects/$projectId"
                        params={{ projectId: p.id }}
                        className="font-medium hover:underline"
                      >
                        {p.name}
                      </Link>{" "}
                      {p.is_sample && <SampleTag />}
                    </TableCell>
                    <TableCell>
                      <Status value={projectHealth(p)} />
                    </TableCell>
                    <TableCell>
                      <Meter value={p.progress} label={`Activity progress, ${p.name}`} />
                    </TableCell>
                    <TableCell>
                      <Meter
                        value={averageAchievement(indicators.filter((i) => i.project_id === p.id))}
                        label={`Indicator achievement, ${p.name}`}
                      />
                    </TableCell>
                    <TableCell className="pr-0">
                      <Meter value={budgetUsed(p)} label={`Budget used, ${p.name}`} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {projects.length > 8 && (
              <Button asChild variant="link" className="px-0">
                <Link to="/projects">See all {projects.length} projects</Link>
              </Button>
            )}
          </Section>
          <div className="grid gap-10 lg:grid-cols-2">
            <Section title="Spending by month" text={`All ${currency} projects`}>
              <Lines
                name="Spent"
                fmt={(n) => money(n, currency)}
                data={data.spend_by_month
                  .filter((m) => m.currency === currency)
                  .map((m) => ({ label: month(m.month), value: m.amount }))}
              />
            </Section>
            <Section title="Projects by status">
              <Pies
                data={["active", "completed", "planning", "on_hold"]
                  .map((s) => ({ label: label(s), value: count(s) }))
                  .filter((d) => d.value)}
              />
            </Section>
          </div>
          <Section title="Indicator achievement" text="Share of the target reached, in percent">
            <Bars
              name="Achieved"
              fmt={(n) => `${n}%`}
              data={indicators
                .map((i) => ({ label: i.name, value: achievement(i) }))
                .filter((i): i is { label: string; value: number } => i.value !== null)
                .slice(0, 8)}
            />
          </Section>
          <div className="grid gap-10 lg:grid-cols-2">
            <Section
              title="Latest reports"
              action={
                <Link to="/reports" className="text-sm text-primary hover:underline">
                  All reports
                </Link>
              }
            >
              {reports.length ? (
                <ul className="divide-y">
                  {reports.slice(0, 5).map((r) => (
                    <li key={r.id} className="flex items-center gap-3 py-3">
                      <Link
                        to="/reports/$reportId"
                        params={{ reportId: r.id }}
                        className="min-w-0 flex-1 truncate text-sm font-medium hover:underline"
                      >
                        {r.title}
                      </Link>
                      {r.is_demo && <DemoTag />}
                      <Status value={r.status} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-3 text-sm text-muted-foreground">
                  No reports yet. Generate one from any project with recorded data.
                </p>
              )}
            </Section>
            <Section title="Next activities">
              {upcoming.length ? (
                <ul className="divide-y">
                  {upcoming.map((a) => (
                    <li key={a.id} className="flex items-center gap-3 py-3 text-sm">
                      <Link
                        to="/projects/$projectId"
                        params={{ projectId: a.project_id }}
                        search={{ tab: "activities" }}
                        className="min-w-0 flex-1 hover:underline"
                      >
                        <span className="block truncate font-medium">{a.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {a.projects?.name}
                        </span>
                      </Link>
                      <span
                        className={
                          a.due_date && a.due_date < today
                            ? "text-xs font-medium text-destructive"
                            : "text-xs text-muted-foreground"
                        }
                      >
                        {a.due_date && a.due_date < today ? "Overdue, " : ""}
                        {day(a.due_date)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-3 text-sm text-muted-foreground">
                  Activities with a due date will appear here.
                </p>
              )}
            </Section>
          </div>
        </div>
      )}
    </>
  );
}
