import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { activitiesQuery, datasetsQuery, expensesQuery, ok, readingsQuery } from "@/lib/data";
import { columnsOf } from "@/lib/files";
import { day, label, money, month, num, options } from "@/lib/format";
import {
  achievement,
  budgetUsed,
  type Indicator,
  type Portfolio,
  type Project,
} from "@/lib/metrics";
import { useAct } from "@/lib/workspace";
import { ConfirmButton, Empty, Meter, Section, Stats, Status } from "./bits";
import { Lines, Pies } from "./charts";
import { RecordDialog, type FieldDef, type Values } from "./record-dialog";

const today = () => new Date().toISOString().slice(0, 10);
const editButton = (what: string) => (open: () => void) => (
  <Button variant="ghost" size="sm" onClick={open} aria-label={`Edit ${what}`}>
    Edit
  </Button>
);
const addButton = (text: string) => (open: () => void) => (
  <Button size="sm" onClick={open}>
    <Plus /> {text}
  </Button>
);

const ACTIVITY: FieldDef[] = [
  { name: "title", label: "Activity", required: true, max: 240 },
  { name: "responsible", label: "Responsible person", max: 120, half: true },
  { name: "due_date", label: "Due date", type: "date", half: true },
  {
    name: "status",
    label: "Status",
    type: "select",
    options: options("not_started", "in_progress", "delayed", "done"),
    half: true,
  },
  {
    name: "progress",
    label: "Progress, %",
    type: "number",
    min: 0,
    max: 100,
    required: true,
    half: true,
    show: (v) => v["status"] !== "done",
  },
  { name: "notes", label: "Notes", type: "textarea", max: 2000 },
];

export function ActivitiesTab({ project }: { project: Project }) {
  const { data } = useSuspenseQuery(activitiesQuery(project.org_id, project.id));
  const { act, busy } = useAct();
  const save = (id: string | null) => (v: Values) => {
    const row = {
      title: v["title"] ?? "",
      responsible: v["responsible"] || null,
      due_date: v["due_date"] || null,
      status: v["status"] || "not_started",
      progress: v["status"] === "done" ? 100 : Math.round(Number(v["progress"] || 0)),
      notes: v["notes"] || null,
    };
    return act(
      async () =>
        ok(
          id
            ? await supabase.from("activities").update(row).eq("id", id)
            : await supabase
                .from("activities")
                .insert({ ...row, org_id: project.org_id, project_id: project.id }),
        ),
      "Activity saved.",
    );
  };
  return (
    <Section
      title="Activities"
      text="Project progress is the average of these percentages."
      action={
        <RecordDialog
          title="Add activity"
          trigger={addButton("Add activity")}
          fields={ACTIVITY}
          initial={{ status: "not_started", progress: "0" }}
          onSubmit={save(null)}
        />
      }
    >
      {data.length ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-52 pl-0">Activity</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Progress</TableHead>
              <TableHead>Due</TableHead>
              <TableHead className="pr-0 text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="pl-0">
                  <span className="font-medium">{a.title}</span>
                  <span className="block text-xs text-muted-foreground">
                    {[a.responsible, a.notes].filter(Boolean).join(". ")}
                  </span>
                </TableCell>
                <TableCell>
                  <Status value={a.status} />
                </TableCell>
                <TableCell>
                  <Meter value={a.progress} label={`Progress, ${a.title}`} />
                </TableCell>
                <TableCell className="whitespace-nowrap">{day(a.due_date)}</TableCell>
                <TableCell className="whitespace-nowrap pr-0 text-right">
                  {a.status !== "done" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      aria-label={`Mark ${a.title} as done`}
                      onClick={() =>
                        act(
                          async () =>
                            ok(
                              await supabase
                                .from("activities")
                                .update({ status: "done", progress: 100 })
                                .eq("id", a.id),
                            ),
                          "Activity marked as done.",
                        )
                      }
                    >
                      Mark done
                    </Button>
                  )}
                  <RecordDialog
                    title="Edit activity"
                    trigger={editButton(a.title)}
                    fields={ACTIVITY}
                    initial={{
                      title: a.title,
                      responsible: a.responsible ?? "",
                      due_date: a.due_date ?? "",
                      status: a.status,
                      progress: String(a.progress),
                      notes: a.notes ?? "",
                    }}
                    onSubmit={save(a.id)}
                  />
                  <ConfirmButton
                    title="Delete this activity?"
                    text={`"${a.title}" will be removed and project progress recalculated.`}
                    aria-label={`Delete ${a.title}`}
                    onConfirm={() =>
                      act(
                        async () => ok(await supabase.from("activities").delete().eq("id", a.id)),
                        "Activity deleted.",
                      )
                    }
                  >
                    Delete
                  </ConfirmButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <Empty
          title="No activities yet"
          text="Add the main pieces of work so progress can be tracked."
        />
      )}
    </Section>
  );
}

function Readings({ indicator }: { indicator: Indicator }) {
  const [open, setOpen] = useState(false);
  const { data } = useQuery({ ...readingsQuery(indicator.org_id, indicator.id), enabled: open });
  const { act, busy } = useAct();
  const [value, setValue] = useState("");
  const [date, setDate] = useState(today);
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        aria-label={`Readings for ${indicator.name}`}
      >
        Readings
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{indicator.name}</DialogTitle>
            <DialogDescription>
              {label(indicator.aggregation)} of all readings:{" "}
              {`${num(indicator.value)} ${indicator.value === null ? "" : indicator.unit}`}
            </DialogDescription>
          </DialogHeader>
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const saved = await act(
                async () =>
                  ok(
                    await supabase.from("indicator_readings").insert({
                      org_id: indicator.org_id,
                      indicator_id: indicator.id,
                      recorded_on: date,
                      value: Number(value),
                    }),
                  ),
                "Reading added.",
              );
              if (saved) setValue("");
            }}
          >
            <div className="min-w-24 flex-1 space-y-1.5">
              <Label htmlFor="reading-value">Value</Label>
              <Input
                id="reading-value"
                type="number"
                step="any"
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </div>
            <div className="min-w-36 flex-1 space-y-1.5">
              <Label htmlFor="reading-date">Date</Label>
              <Input
                id="reading-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <Button disabled={busy}>Add reading</Button>
          </form>
          {data?.length ? (
            <ul className="divide-y border-t text-sm">
              {data.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-1.5">
                  <span className="text-muted-foreground">{day(r.recorded_on)}</span>
                  <span className="flex items-center gap-2">
                    {num(r.value, 2)}
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      aria-label={`Delete reading from ${day(r.recorded_on)}`}
                      onClick={() =>
                        act(async () =>
                          ok(await supabase.from("indicator_readings").delete().eq("id", r.id)),
                        )
                      }
                    >
                      Delete
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              {data ? "No readings yet." : "Loading readings…"}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function IndicatorsTab({
  project,
  indicators,
}: {
  project: Project;
  indicators: Indicator[];
}) {
  const { data: datasets } = useSuspenseQuery(datasetsQuery(project.org_id, project.id));
  const { act } = useAct();
  const columns = datasets.flatMap((d) =>
    columnsOf(d.columns).map((c) => ({
      value: JSON.stringify([d.id, c.name]),
      label: `${d.name}: ${c.name}${c.type === "number" ? " (numbers)" : ""}`,
      type: c.type,
    })),
  );
  const fields: FieldDef[] = [
    { name: "name", label: "Indicator", required: true, max: 240 },
    { name: "unit", label: "Unit", max: 40, half: true, placeholder: "people, %, schools" },
    {
      name: "aggregation",
      label: "How the value is calculated",
      type: "select",
      options: [
        { value: "sum", label: "Add up all values" },
        { value: "average", label: "Average of all values" },
        { value: "latest", label: "Use the latest value" },
        { value: "count", label: "Count the records" },
      ],
      half: true,
    },
    { name: "baseline", label: "Baseline", type: "number", required: true, half: true },
    { name: "target", label: "Target", type: "number", required: true, half: true },
    {
      name: "source",
      label: "Where the values come from",
      type: "select",
      options: [
        { value: "manual", label: "Readings I enter" },
        ...(columns.length ? [{ value: "dataset", label: "A column in a dataset" }] : []),
      ],
    },
    {
      name: "column",
      label: "Dataset column",
      type: "select",
      options: columns,
      show: (v) => v["source"] === "dataset",
    },
  ];
  const save = (id: string | null) => async (v: Values) => {
    const fromData = v["source"] === "dataset";
    const column = columns.find((c) => c.value === v["column"]);
    if (fromData && !column) {
      toast.error("Choose the dataset column to use.");
      return false;
    }
    if (fromData && column?.type !== "number" && v["aggregation"] !== "count") {
      toast.error("This column holds text. Choose a number column, or count the records.");
      return false;
    }
    if (Number(v["target"]) === Number(v["baseline"])) {
      toast.error("The target must be different from the baseline.");
      return false;
    }
    const [dataset_id, dataset_column] =
      fromData && column ? (JSON.parse(column.value) as [string, string]) : [null, null];
    const row = {
      name: v["name"] ?? "",
      unit: v["unit"] ?? "",
      baseline: Number(v["baseline"] || 0),
      target: Number(v["target"]),
      aggregation: v["aggregation"] || "sum",
      source: fromData ? "dataset" : "manual",
      dataset_id,
      dataset_column,
    };
    return act(
      async () =>
        ok(
          id
            ? await supabase.from("indicators").update(row).eq("id", id)
            : await supabase
                .from("indicators")
                .insert({ ...row, org_id: project.org_id, project_id: project.id }),
        ),
      "Indicator saved.",
    );
  };
  return (
    <Section
      title="Indicators"
      text="Achievement is the share of the way from baseline to target."
      action={
        <RecordDialog
          title="Add indicator"
          trigger={addButton("Add indicator")}
          fields={fields}
          initial={{ aggregation: "sum", source: "manual", baseline: "0" }}
          onSubmit={save(null)}
        />
      }
    >
      {indicators.length ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-52 pl-0">Indicator</TableHead>
              <TableHead className="text-right">Baseline</TableHead>
              <TableHead className="text-right">Target</TableHead>
              <TableHead className="text-right">Current</TableHead>
              <TableHead>Achieved</TableHead>
              <TableHead className="pr-0">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {indicators.map((i) => (
              <TableRow key={i.id}>
                <TableCell className="pl-0">
                  <span className="font-medium">{i.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {i.source === "dataset"
                      ? i.dataset_id
                        ? `${label(i.aggregation)} of "${i.dataset_column}" in ${datasets.find((d) => d.id === i.dataset_id)?.name ?? "a dataset"}`
                        : "Its dataset was deleted. Edit to choose another source."
                      : `${label(i.aggregation)} of readings, ${i.unit || "no unit"}`}
                  </span>
                </TableCell>
                <TableCell className="text-right">{num(i.baseline)}</TableCell>
                <TableCell className="text-right">{num(i.target)}</TableCell>
                <TableCell className="whitespace-nowrap text-right">{num(i.value)}</TableCell>
                <TableCell>
                  <Meter value={achievement(i)} label={`Achievement, ${i.name}`} />
                </TableCell>
                <TableCell className="whitespace-nowrap pr-0 text-right">
                  {i.source === "manual" && <Readings indicator={i} />}
                  <RecordDialog
                    title="Edit indicator"
                    trigger={editButton(i.name)}
                    fields={fields}
                    initial={{
                      name: i.name,
                      unit: i.unit,
                      baseline: String(i.baseline),
                      target: String(i.target),
                      aggregation: i.aggregation,
                      source: i.source,
                      column: i.dataset_id ? JSON.stringify([i.dataset_id, i.dataset_column]) : "",
                    }}
                    onSubmit={save(i.id)}
                  />
                  <ConfirmButton
                    title="Delete this indicator?"
                    text={`"${i.name}" and all its readings will be deleted.`}
                    aria-label={`Delete ${i.name}`}
                    onConfirm={() =>
                      act(
                        async () => ok(await supabase.from("indicators").delete().eq("id", i.id)),
                        "Indicator deleted.",
                      )
                    }
                  >
                    Delete
                  </ConfirmButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <Empty
          title="No indicators yet"
          text="Add what this project promised to achieve, with a baseline and a target."
        />
      )}
    </Section>
  );
}

const EXPENSE: FieldDef[] = [
  { name: "category", label: "Category", required: true, max: 80, half: true },
  { name: "amount", label: "Amount", type: "number", min: 0.01, required: true, half: true },
  { name: "spent_on", label: "Date", type: "date", required: true, half: true },
  { name: "description", label: "Description", max: 300 },
];

export function BudgetTab({ project, portfolio }: { project: Project; portfolio: Portfolio }) {
  const { data } = useSuspenseQuery(expensesQuery(project.org_id, project.id));
  const { act } = useAct();
  const [all, setAll] = useState(false);
  const fmt = (n: number) => money(n, project.currency);
  const save = (id: string | null) => (v: Values) => {
    const row = {
      category: v["category"] ?? "",
      amount: Number(v["amount"]),
      spent_on: v["spent_on"] ?? "",
      description: v["description"] || null,
    };
    return act(
      async () =>
        ok(
          id
            ? await supabase.from("expenses").update(row).eq("id", id)
            : await supabase
                .from("expenses")
                .insert({ ...row, org_id: project.org_id, project_id: project.id }),
        ),
      "Spending saved.",
    );
  };
  return (
    <div className="space-y-10">
      <Stats
        items={[
          { label: "Budget", value: money(project.budget, project.currency, true) },
          { label: "Spent", value: money(project.spent, project.currency, true) },
          {
            label: project.spent > project.budget ? "Over budget" : "Remaining",
            value: money(Math.abs(project.budget - project.spent), project.currency, true),
          },
          { label: "Budget used", value: `${budgetUsed(project)}%` },
        ]}
      />
      <div className="grid gap-10 lg:grid-cols-2">
        <Section title="Spending by month">
          <Lines
            name="Spent"
            fmt={fmt}
            data={portfolio.spend_by_month.map((m) => ({ label: month(m.month), value: m.amount }))}
          />
        </Section>
        <Section title="Spending by category">
          <Pies
            fmt={fmt}
            data={portfolio.spend_by_category.map((c) => ({ label: c.label, value: c.amount }))}
          />
        </Section>
      </div>
      <Section
        title="Spending records"
        action={
          <RecordDialog
            title="Add spending"
            trigger={addButton("Add spending")}
            fields={EXPENSE}
            initial={{ spent_on: today() }}
            onSubmit={save(null)}
          />
        }
      >
        {data.length ? (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-0">Date</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="min-w-40">Description</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="pr-0">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(all ? data : data.slice(0, 12)).map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="whitespace-nowrap pl-0">{day(e.spent_on)}</TableCell>
                    <TableCell>{e.category}</TableCell>
                    <TableCell className="text-muted-foreground">{e.description}</TableCell>
                    <TableCell className="text-right">{fmt(e.amount)}</TableCell>
                    <TableCell className="whitespace-nowrap pr-0 text-right">
                      <RecordDialog
                        title="Edit spending"
                        trigger={editButton(`${e.category}, ${day(e.spent_on)}`)}
                        fields={EXPENSE}
                        initial={{
                          category: e.category,
                          amount: String(e.amount),
                          spent_on: e.spent_on,
                          description: e.description ?? "",
                        }}
                        onSubmit={save(e.id)}
                      />
                      <ConfirmButton
                        title="Delete this record?"
                        text={`${fmt(e.amount)} for ${e.category} will be removed from the project total.`}
                        aria-label={`Delete ${e.category}, ${day(e.spent_on)}`}
                        onConfirm={() =>
                          act(
                            async () => ok(await supabase.from("expenses").delete().eq("id", e.id)),
                            "Spending deleted.",
                          )
                        }
                      >
                        Delete
                      </ConfirmButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {!all && data.length > 12 && (
              <Button variant="link" className="px-0" onClick={() => setAll(true)}>
                Show all {data.length} records
              </Button>
            )}
          </>
        ) : (
          <Empty
            title="No spending yet"
            text="Record what was spent to compare it with the budget."
          />
        )}
      </Section>
    </div>
  );
}
