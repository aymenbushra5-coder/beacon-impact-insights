import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import {
  Empty,
  Meter,
  PageError,
  PageHeader,
  Pick,
  SampleTag,
  Status,
} from "@/components/app/bits";
import { ProjectDialog } from "@/components/app/project-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { portfolioQuery } from "@/lib/data";
import { day, money, options } from "@/lib/format";
import { budgetUsed, projectHealth } from "@/lib/metrics";
import { PLANS } from "@/lib/plans";
import { appHead, useOrg } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated/projects/")({
  validateSearch: (s: Record<string, unknown>): { q?: string; status?: string } => ({
    ...(typeof s["q"] === "string" && s["q"] ? { q: s["q"] } : {}),
    ...(typeof s["status"] === "string" ? { status: s["status"] } : {}),
  }),
  head: () => appHead("Projects"),
  errorComponent: PageError,
  component: Projects,
});

function Projects() {
  const { orgId, plan } = useOrg();
  const { data } = useSuspenseQuery(portfolioQuery(orgId));
  const { q = "", status = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const own = data.projects.filter((p) => !p.is_sample).length;
  const limit = PLANS[plan].projects;
  const text = q.toLowerCase();
  const list = data.projects.filter(
    (p) =>
      (status === "all" || p.status === status) &&
      [p.name, p.code, p.donor, p.location].some((s) => s?.toLowerCase().includes(text)),
  );
  const create = (open: () => void) => (
    <Button onClick={open}>
      <Plus /> New project
    </Button>
  );
  return (
    <>
      <PageHeader
        title="Projects"
        text={
          limit === null
            ? `${own} of your own projects. Your plan has no project limit.`
            : `${own} of ${limit} projects in your plan. Sample projects are not counted.`
        }
      >
        <ProjectDialog trigger={create} />
      </PageHeader>
      <div className="mb-5 flex gap-3">
        <Input
          type="search"
          aria-label="Search projects"
          placeholder="Search name, donor or place"
          value={q}
          onChange={(e) =>
            navigate({
              to: ".",
              replace: true,
              search: (prev) => {
                const { q: _q, ...rest } = prev;
                return e.target.value ? { ...rest, q: e.target.value } : rest;
              },
            })
          }
          className="max-w-sm"
        />
        <Pick
          label="Status"
          value={status}
          onChange={(v) =>
            navigate({ to: ".", replace: true, search: (prev) => ({ ...prev, status: v }) })
          }
          items={[
            { value: "all", label: "All statuses" },
            ...options("active", "planning", "on_hold", "completed"),
          ]}
          className="w-36 shrink-0"
        />
      </div>
      {list.length ? (
        <ul className="divide-y border-y">
          {list.map((p) => (
            <li key={p.id} className="grid gap-4 py-5 md:grid-cols-[minmax(0,1fr)_16rem] md:gap-10">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Link
                    to="/projects/$projectId"
                    params={{ projectId: p.id }}
                    className="font-semibold hover:underline"
                  >
                    {p.name}
                  </Link>
                  <Status value={projectHealth(p)} />
                  {p.is_sample && <SampleTag />}
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {p.description || "No description yet."}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {[p.donor, p.location, `${day(p.start_date)} to ${day(p.end_date)}`]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>
              <dl className="space-y-2 text-xs text-muted-foreground">
                <div>
                  <dt>Activity progress</dt>
                  <dd className="text-foreground">
                    <Meter value={p.progress} label={`Activity progress, ${p.name}`} />
                  </dd>
                </div>
                <div>
                  <dt>Budget used of {money(p.budget, p.currency)}</dt>
                  <dd className="text-foreground">
                    <Meter value={budgetUsed(p)} label={`Budget used, ${p.name}`} />
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      ) : data.projects.length ? (
        <Empty title="No matching projects" text="Try another search word or status.">
          <Button variant="outline" onClick={() => navigate({ to: ".", search: {} })}>
            Clear filters
          </Button>
        </Empty>
      ) : (
        <Empty
          title="No projects yet"
          text="A project holds activities, spending, data and reports."
        >
          <ProjectDialog trigger={create} />
        </Empty>
      )}
    </>
  );
}
