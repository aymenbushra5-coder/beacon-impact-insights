import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json, Tables } from "@/integrations/supabase/types";
import type { Portfolio } from "./metrics";

export function must<T>(res: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (res.error) throw new Error(res.error.message);
  return res.data as NonNullable<T>;
}
export function ok(res: { error: { message: string } | null }) {
  if (res.error) throw new Error(res.error.message);
}

/** The API returns rows in pages, so keep reading until a page comes back empty. */
async function all<T>(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const out: T[] = [];
  for (;;) {
    const rows = must(await page(out.length, out.length + 999));
    if (!rows.length) return out;
    out.push(...rows);
  }
}

export const workspaceQuery = () =>
  queryOptions({
    queryKey: ["workspace"],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) throw new Error("Please sign in again.");
      const user = data.user;
      const [profile, memberships, invites] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single().then(must),
        supabase
          .from("organization_members")
          .select("org_id, role, organizations(*)")
          .eq("user_id", user.id)
          .order("created_at")
          .then(must),
        supabase
          .from("organization_invites")
          .select("id, org_name, role")
          .eq("email", (user.email ?? "").toLowerCase())
          .then(must),
      ]);
      return {
        profile,
        memberships: memberships as {
          org_id: string;
          role: string;
          organizations: Tables<"organizations">;
        }[],
        invites,
        hasPassword: user.identities?.some((i) => i.provider === "email") ?? false,
      };
    },
  });

export const portfolioQuery = (orgId: string, projectId?: string) =>
  queryOptions({
    queryKey: ["org", orgId, "portfolio", projectId ?? "all"],
    queryFn: async () =>
      must(
        await supabase.rpc("portfolio", {
          _org: orgId,
          ...(projectId ? { _project: projectId } : {}),
        }),
      ) as unknown as Portfolio,
  });

export const activitiesQuery = (orgId: string, projectId: string) =>
  queryOptions({
    queryKey: ["org", orgId, "activities", projectId],
    queryFn: () =>
      all((a, b) =>
        supabase
          .from("activities")
          .select("*")
          .eq("project_id", projectId)
          .order("created_at")
          .order("id")
          .range(a, b),
      ),
  });

export const upcomingQuery = (orgId: string) =>
  queryOptions({
    queryKey: ["org", orgId, "upcoming"],
    queryFn: async () =>
      must(
        await supabase
          .from("activities")
          .select("id, title, due_date, status, project_id, projects(name)")
          .eq("org_id", orgId)
          .neq("status", "done")
          .not("due_date", "is", null)
          .order("due_date")
          .limit(6),
      ),
  });

export const expensesQuery = (orgId: string, projectId: string) =>
  queryOptions({
    queryKey: ["org", orgId, "expenses", projectId],
    queryFn: () =>
      all((a, b) =>
        supabase
          .from("expenses")
          .select("*")
          .eq("project_id", projectId)
          .order("spent_on", { ascending: false })
          .order("id")
          .range(a, b),
      ),
  });

export const readingsQuery = (orgId: string, indicatorId: string) =>
  queryOptions({
    queryKey: ["org", orgId, "readings", indicatorId],
    queryFn: () =>
      all((a, b) =>
        supabase
          .from("indicator_readings")
          .select("*")
          .eq("indicator_id", indicatorId)
          .order("recorded_on", { ascending: false })
          .order("id")
          .range(a, b),
      ),
  });

export const datasetsQuery = (orgId: string, projectId?: string) =>
  queryOptions({
    queryKey: ["org", orgId, "datasets", projectId ?? "all"],
    queryFn: () =>
      all((a, b) => {
        const q = supabase
          .from("datasets")
          .select("*, projects(name), dataset_rows(count)")
          .eq("org_id", orgId)
          .order("created_at", { ascending: false })
          .order("id");
        return (projectId ? q.eq("project_id", projectId) : q).range(a, b);
      }),
  });
export const rowCount = (d: { dataset_rows: unknown }) =>
  (d.dataset_rows as { count: number }[])[0]?.count ?? 0;

export const datasetQuery = (orgId: string, id: string) =>
  queryOptions({
    queryKey: ["org", orgId, "dataset", id],
    queryFn: async () => {
      const res = await supabase
        .from("datasets")
        .select("*, projects(name)")
        .eq("org_id", orgId)
        .eq("id", id)
        .maybeSingle();
      return res.error ? null : res.data;
    },
  });

export const PAGE_SIZE = 25;
export const rowsQuery = (orgId: string, datasetId: string, page: number) =>
  queryOptions({
    queryKey: ["org", orgId, "rows", datasetId, page],
    queryFn: async () => {
      const res = await supabase
        .from("dataset_rows")
        .select("id, data, position", { count: "exact" })
        .eq("dataset_id", datasetId)
        .order("position")
        .order("id")
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
      return { rows: must(res), total: res.count ?? 0 };
    },
  });
export const allRows = (datasetId: string) =>
  all<{ data: Json }>((a, b) =>
    supabase
      .from("dataset_rows")
      .select("data")
      .eq("dataset_id", datasetId)
      .order("position")
      .order("id")
      .range(a, b),
  );

export const reportsQuery = (orgId: string, projectId?: string) =>
  queryOptions({
    queryKey: ["org", orgId, "reports", projectId ?? "all"],
    queryFn: () =>
      all((a, b) => {
        const q = supabase
          .from("reports")
          .select("id, title, report_type, status, is_demo, created_at, project_id, projects(name)")
          .eq("org_id", orgId)
          .order("created_at", { ascending: false })
          .order("id");
        return (projectId ? q.eq("project_id", projectId) : q).range(a, b);
      }),
  });

export const reportQuery = (orgId: string, id: string) =>
  queryOptions({
    queryKey: ["org", orgId, "report", id],
    queryFn: async () => {
      const res = await supabase
        .from("reports")
        .select("*")
        .eq("org_id", orgId)
        .eq("id", id)
        .maybeSingle();
      return res.error ? null : res.data;
    },
  });

export const usageQuery = (orgId: string) =>
  queryOptions({
    queryKey: ["org", orgId, "usage"],
    queryFn: async () => {
      const res = await supabase.rpc("report_usage", { _org: orgId });
      if (res.error) throw new Error(res.error.message);
      return res.data;
    },
  });

export const teamQuery = (orgId: string) =>
  queryOptions({
    queryKey: ["org", orgId, "team"],
    queryFn: async () => {
      const [members, invites] = await Promise.all([
        supabase
          .from("organization_members")
          .select("user_id, role, created_at, profiles(full_name, email, job_title)")
          .eq("org_id", orgId)
          .order("created_at")
          .then(must),
        supabase
          .from("organization_invites")
          .select("id, email, role, created_at")
          .eq("org_id", orgId)
          .order("created_at")
          .then(must),
      ]);
      return { members, invites };
    },
  });

export const supportQuery = (orgId: string) =>
  queryOptions({
    queryKey: ["org", orgId, "support"],
    queryFn: async () =>
      must(
        await supabase
          .from("support_requests")
          .select("id, subject, priority, status, created_at")
          .eq("org_id", orgId)
          .order("created_at", { ascending: false })
          .limit(20),
      ),
  });

export async function groupDataset(a: {
  dataset: string;
  group: string;
  value: string;
  agg: string;
  byLabel: boolean;
}) {
  return must(
    await supabase.rpc("dataset_group", {
      _dataset: a.dataset,
      _group: a.group,
      _value: a.value,
      _agg: a.agg,
      _by_label: a.byLabel,
    }),
  ) as unknown as { label: string; value: number }[];
}
