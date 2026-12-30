import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { must, ok } from "@/lib/data";
import { options } from "@/lib/format";
import { useAct, useOrg } from "@/lib/workspace";
import { RecordDialog, type FieldDef, type Values } from "./record-dialog";

const CURRENCIES = ["USD", "EUR", "GBP", "CHF", "CAD", "AUD", "SEK", "NOK", "DKK", "JPY"].concat(
  ["AED", "EGP", "ETB", "GHS", "INR", "JOD", "KES", "MWK", "NGN", "PKR", "SAR", "SDG", "SSP"],
  ["TRY", "TZS", "UGX", "XAF", "XOF", "ZAR", "ZMW"],
);

const FIELDS: FieldDef[] = [
  { name: "name", label: "Project name", required: true, max: 200 },
  { name: "description", label: "Description", type: "textarea" },
  {
    name: "objectives",
    label: "Objectives",
    type: "textarea",
    help: "Write one objective per line.",
  },
  { name: "start_date", label: "Start date", type: "date", required: true, half: true },
  { name: "end_date", label: "End date", type: "date", required: true, half: true },
  { name: "budget", label: "Budget", type: "number", min: 0, required: true, half: true },
  {
    name: "currency",
    label: "Currency",
    type: "select",
    options: CURRENCIES.map((c) => ({ value: c, label: c })),
    half: true,
  },
  {
    name: "status",
    label: "Status",
    type: "select",
    options: options("planning", "active", "on_hold", "completed"),
    half: true,
  },
  { name: "code", label: "Project code", max: 40, half: true },
  { name: "donor", label: "Donor", half: true },
  { name: "location", label: "Location", half: true },
  { name: "sector", label: "Sector", max: 100, half: true },
  {
    name: "challenges",
    label: "Challenges",
    type: "textarea",
    help: "Delays, risks or changes you want included in reports.",
  },
];

const toRow = (v: Values) => ({
  name: v["name"] ?? "",
  description: v["description"] ?? "",
  objectives: (v["objectives"] ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean),
  start_date: v["start_date"] ?? "",
  end_date: v["end_date"] ?? "",
  budget: Number(v["budget"] || 0),
  currency: v["currency"] || "USD",
  status: v["status"] || "planning",
  code: v["code"] || null,
  donor: v["donor"] || null,
  location: v["location"] || null,
  sector: v["sector"] || null,
  challenges: v["challenges"] ?? "",
});

export function ProjectDialog({
  project,
  trigger,
}: {
  project?: Tables<"projects">;
  trigger: (open: () => void) => ReactNode;
}) {
  const { orgId } = useOrg();
  const { act } = useAct();
  const navigate = useNavigate();
  const year = new Date().getFullYear();
  const initial: Values = project
    ? {
        ...Object.fromEntries(FIELDS.map((f) => [f.name, String(project[f.name as "name"] ?? "")])),
        objectives: project.objectives.join("\n"),
      }
    : {
        status: "planning",
        currency: "USD",
        budget: "0",
        start_date: `${year}-01-01`,
        end_date: `${year}-12-31`,
      };
  return (
    <RecordDialog
      title={project ? "Edit project" : "New project"}
      submit={project ? "Save changes" : "Create project"}
      trigger={trigger}
      fields={FIELDS}
      initial={initial}
      onSubmit={async (v) => {
        const row = toRow(v);
        if (row.end_date < row.start_date) {
          toast.error("The end date must be on or after the start date.");
          return false;
        }
        if (project)
          return act(
            async () => ok(await supabase.from("projects").update(row).eq("id", project.id)),
            "Project saved.",
          );
        return act(async () => {
          const created = must(
            await supabase
              .from("projects")
              .insert({ ...row, org_id: orgId })
              .select("id")
              .single(),
          );
          await navigate({ to: "/projects/$projectId", params: { projectId: created.id } });
        }, "Project created.");
      }}
    />
  );
}
