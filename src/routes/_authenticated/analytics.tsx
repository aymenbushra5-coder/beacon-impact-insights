import { useQuery, useSuspenseQueries } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Empty, Locked, Meter, PageError, PageHeader, Pick, Section } from "@/components/app/bits";
import { Bars, Lines, Pies } from "@/components/app/charts";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Tables } from "@/integrations/supabase/types";
import { datasetsQuery, groupDataset, portfolioQuery } from "@/lib/data";
import { columnsOf } from "@/lib/files";
import { day, errorText, num } from "@/lib/format";
import {
  averageAchievement,
  budgetUsed,
  timeElapsed,
  trend,
  type Indicator,
  type Portfolio,
} from "@/lib/metrics";
import { appHead, useOrg } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => appHead("Analytics"),
  errorComponent: PageError,
  component: Analytics,
});

function Control({
  id,
  text,
  ...pick
}: { id: string; text: string } & Omit<React.ComponentProps<typeof Pick>, "id">) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>{text}</Label>
      <Pick id={id} {...pick} />
    </div>
  );
}

type Dataset = Tables<"datasets"> & { projects: { name: string } | null };

function ChartBuilder({ datasets }: { datasets: Dataset[] }) {
  const [picked, setPicked] = useState("");
  const [group, setGroup] = useState("");
  const [measure, setMeasure] = useState("count");
  const [chart, setChart] = useState("bar");
  const dataset = datasets.find((d) => d.id === picked) ?? datasets[0];
  const columns = columnsOf(dataset?.columns);
  const by =
    columns.find((c) => c.name === group) ??
    columns.find((c) => c.type === "text" && !/^(id|household|farm|name)$/i.test(c.name)) ??
    columns[0];
  const measures = [
    { value: "count", label: "Number of records" },
    ...columns
      .filter((c) => c.type === "number")
      .flatMap((c) => [
        { value: `average:${c.name}`, label: `Average ${c.name}` },
        { value: `sum:${c.name}`, label: `Total ${c.name}` },
      ]),
  ];
  const chosen = measures.find((m) => m.value === measure) ?? measures[0]!;
  const [agg = "count", ...rest] = chosen.value.split(":");
  // Slices of an average do not add up to a whole, so averages have no pie chart.
  const shape = agg === "average" && chart === "pie" ? "bar" : chart;
  const args = {
    dataset: dataset?.id ?? "",
    group: by?.name ?? "",
    value: rest.join(":"),
    agg,
    byLabel: shape === "line",
  };
  const { data, error } = useQuery({
    queryKey: ["org", dataset?.org_id, "group", args],
    queryFn: () => groupDataset(args),
    enabled: !!dataset && !!by,
  });
  if (!dataset)
    return (
      <Empty title="No datasets yet" text="Upload a file on the Data page, then chart it here." />
    );
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Control
          id="chart-data"
          text="Dataset"
          value={dataset.id}
          onChange={(v) => {
            setPicked(v);
            setGroup("");
            setMeasure("count");
          }}
          items={datasets.map((d) => ({ value: d.id, label: d.name }))}
        />
        <Control
          id="chart-group"
          text="Group by"
          value={by?.name ?? ""}
          onChange={setGroup}
          items={columns.map((c) => ({ value: c.name, label: c.name }))}
        />
        <Control
          id="chart-measure"
          text="Show"
          value={chosen.value}
          onChange={setMeasure}
          items={measures}
        />
        <Control
          id="chart-shape"
          text="Chart"
          value={shape}
          onChange={setChart}
          items={[
            { value: "bar", label: "Bar chart" },
            { value: "line", label: "Line graph" },
            ...(agg === "average" ? [] : [{ value: "pie", label: "Pie chart" }]),
          ]}
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {errorText(error)}
        </p>
      ) : !data ? (
        <div className="h-52 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      ) : shape === "pie" ? (
        <Pies data={data} />
      ) : shape === "line" ? (
        <Lines data={data} name={chosen.label} />
      ) : (
        <Bars data={data} name={chosen.label} />
      )}
      {data && data.length >= 24 && (
        <p className="text-xs text-muted-foreground">Only 24 groups are shown.</p>
      )}
    </div>
  );
}

function Trends({ portfolio }: { portfolio: Portfolio }) {
  const items = portfolio.indicators.filter((i) => i.readings.length > 1);
  const [picked, setPicked] = useState("");
  const current: Indicator | undefined = items.find((i) => i.id === picked) ?? items[0];
  if (!current)
    return (
      <Empty title="No trends yet" text="An indicator needs at least two readings to show a trend." />
    );
  const project = portfolio.projects.find((p) => p.id === current.project_id);
  return (
    <div className="space-y-4">
      <Pick
        label="Indicator"
        value={current.id}
        onChange={setPicked}
        items={items.map((i) => ({ value: i.id, label: i.name }))}
        className="max-w-sm"
      />
      <p className="text-sm text-muted-foreground">
        {project?.name}. Target: {num(current.target)} {current.unit}
        {current.aggregation === "sum" && ", shown as a running total"}
      </p>
      <Lines
        name={current.unit || "Value"}
        data={trend(current).map((r) => ({ label: day(r.date), value: r.value }))}
      />
    </div>
  );
}

function Compare({ portfolio }: { portfolio: Portfolio }) {
  const rows = portfolio.projects.map((p) => ({
    ...p,
    score: averageAchievement(portfolio.indicators.filter((i) => i.project_id === p.id)),
    time: timeElapsed(p),
  }));
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="min-w-52 pl-0">Project</TableHead>
          <TableHead>Time elapsed</TableHead>
          <TableHead>Activity progress</TableHead>
          <TableHead>Indicators</TableHead>
          <TableHead>Budget used</TableHead>
          <TableHead className="pr-0 text-right">Progress against time</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((p) => {
          const gap = p.progress - p.time;
          return (
            <TableRow key={p.id}>
              <TableCell className="py-3 pl-0">
                <Link
                  to="/projects/$projectId"
                  params={{ projectId: p.id }}
                  className="font-medium hover:underline"
                >
                  {p.name}
                </Link>
              </TableCell>
              {(
                [
                  ["Time elapsed", p.time],
                  ["Activity progress", p.progress],
                  ["Indicators", p.score],
                  ["Budget used", budgetUsed(p)],
                ] as const
              ).map(([k, v]) => (
                <TableCell key={k}>
                  <Meter value={v} label={`${k}, ${p.name}`} />
                </TableCell>
              ))}
              <TableCell className="whitespace-nowrap pr-0 text-right">
                {gap === 0
                  ? "On schedule"
                  : `${Math.abs(gap)} points ${gap > 0 ? "ahead" : "behind"}`}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function Analytics() {
  const { orgId, paid, plan } = useOrg();
  const [{ data: portfolio }, { data: datasets }] = useSuspenseQueries({
    queries: [portfolioQuery(orgId), datasetsQuery(orgId)],
  });
  return (
    <>
      <PageHeader title="Analytics" text="Look closer at your records, trends and projects." />
      <div className="space-y-12">
        <Section title="Chart builder" text="Turn any dataset into a chart">
          {paid ? (
            <ChartBuilder datasets={datasets as Dataset[]} />
          ) : (
            <Locked
              plan="pro"
              title="Chart your own datasets"
              text="Group, count and average your records as bar, line or pie charts."
            />
          )}
        </Section>
        <Section title="Indicator trends">
          {paid ? (
            <Trends portfolio={portfolio} />
          ) : (
            <Locked
              plan="pro"
              title="Follow indicators over time"
              text="See how each indicator has moved towards its target."
            />
          )}
        </Section>
        <Section title="Project comparison">
          {plan === "organization" ? (
            <Compare portfolio={portfolio} />
          ) : (
            <Locked
              plan="organization"
              title="Compare every project"
              text="Put time, progress, indicators and budget side by side for the whole portfolio."
            />
          )}
        </Section>
      </div>
    </>
  );
}
