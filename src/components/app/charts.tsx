import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { num } from "@/lib/format";

export interface Point {
  label: string;
  value: number;
}
type Fmt = (n: number) => string;
const COLORS = [1, 2, 3, 4, 5].map((n) => `var(--chart-${n})`);
const color = (i: number) => COLORS[i % COLORS.length]!;
const tick = { fontSize: 11, fill: "var(--muted-foreground)" };
const tip = {
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: 6,
    fontSize: 12,
  },
};
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const compact: Fmt = (n) =>
  new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);

const NoData = () => (
  <p className="flex h-40 items-center justify-center text-sm text-muted-foreground">
    There is no data to chart yet.
  </p>
);

/** Horizontal bars, so long project and indicator names stay readable. */
export function Bars({
  data,
  fmt = num,
  name = "Value",
  accent = color(0),
}: {
  data: Point[];
  fmt?: Fmt;
  name?: string;
  accent?: string;
}) {
  if (!data.length) return <NoData />;
  return (
    <ResponsiveContainer width="100%" height={Math.max(130, data.length * 38 + 30)}>
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 16, top: 4, bottom: 0 }}>
        <CartesianGrid horizontal={false} stroke="var(--border)" />
        <XAxis
          type="number"
          tick={tick}
          tickFormatter={compact}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="label"
          width={132}
          tick={tick}
          tickFormatter={(s: string) => cut(s, 21)}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          {...tip}
          cursor={{ fill: "var(--muted)" }}
          formatter={(v) => [fmt(Number(v)), name]}
        />
        <Bar dataKey="value" fill={accent} barSize={16} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function Lines({
  data,
  fmt = num,
  name = "Value",
  accent = color(0),
}: {
  data: Point[];
  fmt?: Fmt;
  name?: string;
  accent?: string;
}) {
  if (!data.length) return <NoData />;
  return (
    <ResponsiveContainer width="100%" height={230}>
      <LineChart data={data} margin={{ left: 0, right: 16, top: 8, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} minTickGap={24} />
        <YAxis width={44} tick={tick} tickFormatter={compact} axisLine={false} tickLine={false} />
        <Tooltip {...tip} formatter={(v) => [fmt(Number(v)), name]} />
        <Line
          dataKey="value"
          stroke={accent}
          strokeWidth={2.25}
          dot={{ r: 2.5, fill: accent }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function Pies({ data, fmt = num }: { data: Point[]; fmt?: Fmt }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  if (!total) return <NoData />;
  const items =
    data.length > 5
      ? [
          ...data.slice(0, 4),
          { label: "Other", value: data.slice(4).reduce((a, d) => a + d.value, 0) },
        ]
      : data;
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 py-2">
      <div className="size-40 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={items}
              dataKey="value"
              nameKey="label"
              outerRadius="100%"
              stroke="var(--background)"
              strokeWidth={2}
              startAngle={90}
              endAngle={-270}
              isAnimationActive={false}
            >
              {items.map((d, i) => (
                <Cell key={d.label} fill={color(i)} />
              ))}
            </Pie>
            <Tooltip {...tip} formatter={(v, n) => [fmt(Number(v)), n]} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="min-w-40 flex-1 space-y-1.5 text-sm">
        {items.map((d, i) => (
          <li key={d.label} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0" style={{ background: color(i) }} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{d.label}</span>
            <span className="tabular-nums text-muted-foreground">
              {fmt(d.value)} ({Math.round((d.value / total) * 100)}%)
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
