import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, FileText, Pencil } from "lucide-react";
import { toast } from "sonner";
import {
  ConfirmButton,
  Missing,
  PageError,
  PageHeader,
  SampleTag,
  Section,
  Stats,
  Status,
} from "@/components/app/bits";
import { Bars } from "@/components/app/charts";
import { DatasetList } from "@/components/app/dataset-list";
import { GenerateDialog } from "@/components/app/generate-dialog";
import { ProjectDialog } from "@/components/app/project-form";
import { ActivitiesTab, BudgetTab, IndicatorsTab } from "@/components/app/project-tabs";
import { ReportList } from "@/components/app/report-list";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { must, ok, portfolioQuery } from "@/lib/data";
import { exportProject } from "@/lib/export";
import { day, errorText, label, money } from "@/lib/format";
import {
  achievement,
  averageAchievement,
  budgetUsed,
  projectHealth,
  timeElapsed,
} from "@/lib/metrics";
import { appHead, isUuid, useAct, useOrg } from "@/lib/workspace";

const TABS = ["overview", "activities", "indicators", "budget", "data", "reports"] as const;
type Tab = (typeof TABS)[number];
const isTab = (v: unknown): v is Tab => TABS.includes(v as Tab);

export const Route = createFileRoute("/_authenticated/projects/$projectId")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } =>
    isTab(s["tab"]) ? { tab: s["tab"] } : {},
  head: () => appHead("Project"),
  errorComponent: PageError,
  component: Page,
});

function Page() {
  const { projectId } = Route.useParams();
  return isUuid(projectId) ? <ProjectPage key={projectId} id={projectId} /> : <Missing />;
}

function ProjectPage({ id }: { id: string }) {
  const { orgId, paid, isAdmin } = useOrg();
  const { tab = "overview" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { act } = useAct();
  const { data } = useSuspenseQuery(portfolioQuery(orgId, id));
  const project = data.projects[0];
  if (!project) return <Missing />;
  const { indicators } = data;
  const score = averageAchievement(indicators);
  const save = (format: "xlsx" | "csv") => () =>
    exportProject(orgId, id, format).catch((e: unknown) => toast.error(errorText(e)));

  return (
    <>
      <p className="mb-2 text-sm">
        <Link to="/projects" className="text-muted-foreground hover:text-foreground">
          Projects
        </Link>
      </p>
      <PageHeader
        title={project.name}
        text={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Status value={projectHealth(project)} />
            {project.is_sample && <SampleTag />}
            <span>
              {day(project.start_date)} to {day(project.end_date)}
            </span>
          </span>
        }
      >
        <ProjectDialog
          project={project}
          trigger={(open) => (
            <Button variant="outline" onClick={open}>
              <Pencil /> Edit
            </Button>
          )}
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <Download /> Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem disabled={!paid} onSelect={save("xlsx")}>
              All data, Excel{!paid && " (Pro plan)"}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={save("csv")}>Indicators, CSV</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <GenerateDialog
          projectId={id}
          trigger={(open) => (
            <Button onClick={open}>
              <FileText /> Generate report
            </Button>
          )}
        />
      </PageHeader>
      <nav aria-label="Project sections" className="mb-8 flex overflow-x-auto border-b">
        {TABS.map((t) => (
          <Link
            key={t}
            to="."
            search={{ tab: t }}
            replace
            resetScroll={false}
            aria-current={t === tab ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm capitalize first:pl-0 ${
              t === tab
                ? "border-primary font-medium text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t}
          </Link>
        ))}
      </nav>
      {tab === "overview" && (
        <div className="space-y-10">
          <Stats
            items={[
              {
                label: "Activity progress",
                value: `${project.progress}%`,
                note: `${project.activities_done} of ${project.activities_total} complete`,
              },
              {
                label: "Indicator achievement",
                value: score === null ? "No data" : `${score}%`,
                note: `${indicators.length} indicators`,
              },
              {
                label: "Budget used",
                value: `${budgetUsed(project)}%`,
                note: `of ${money(project.budget, project.currency)}`,
              },
              { label: "Time elapsed", value: `${timeElapsed(project)}%` },
            ]}
          />
          <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
            <div className="space-y-8">
              <Section title="Description">
                <p className="whitespace-pre-line text-sm leading-relaxed">
                  {project.description || "No description yet."}
                </p>
              </Section>
              <Section title="Objectives">
                {project.objectives.length ? (
                  <ol className="list-decimal space-y-2 pl-5 text-sm">
                    {project.objectives.map((o) => (
                      <li key={o}>{o}</li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-muted-foreground">No objectives yet.</p>
                )}
              </Section>
              <Section title="Challenges">
                <p className="whitespace-pre-line text-sm leading-relaxed">
                  {project.challenges || "None recorded."}
                </p>
              </Section>
            </div>
            <Section title="Details">
              <dl className="divide-y text-sm">
                {(
                  [
                    ["Status", label(project.status)],
                    ["Code", project.code],
                    ["Donor", project.donor],
                    ["Location", project.location],
                    ["Sector", project.sector],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[6rem_1fr] py-2.5">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd>{v || "Not recorded"}</dd>
                  </div>
                ))}
              </dl>
            </Section>
          </div>
          <Section title="Indicator achievement" text="Share of the target reached, in percent">
            <Bars
              name="Achieved"
              fmt={(n) => `${n}%`}
              data={indicators
                .map((i) => ({ label: i.name, value: achievement(i) }))
                .filter((i): i is { label: string; value: number } => i.value !== null)}
            />
          </Section>
          {isAdmin && (
            <div className="border-t pt-5">
              <ConfirmButton
                variant="outline"
                title="Delete this project?"
                text={`"${project.name}" and all its activities, spending, data and reports will be permanently deleted.`}
                confirm="Delete project"
                onConfirm={() =>
                  act(async () => {
                    const files = must(
                      await supabase
                        .from("datasets")
                        .select("file_path")
                        .eq("project_id", id)
                        .not("file_path", "is", null),
                    ).flatMap((f) => f.file_path ?? []);
                    ok(await supabase.from("projects").delete().eq("id", id));
                    if (files.length) await supabase.storage.from("project-files").remove(files);
                    await navigate({ to: "/projects" });
                  }, "Project deleted.")
                }
              >
                Delete project
              </ConfirmButton>
            </div>
          )}
        </div>
      )}
      {tab === "activities" && <ActivitiesTab project={project} />}
      {tab === "indicators" && <IndicatorsTab project={project} indicators={indicators} />}
      {tab === "budget" && <BudgetTab project={project} portfolio={data} />}
      {tab === "data" && <DatasetList projectId={id} />}
      {tab === "reports" && <ReportList projectId={id} />}
    </>
  );
}
