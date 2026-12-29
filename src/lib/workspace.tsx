import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { workspaceQuery } from "./data";
import { errorText } from "./format";
import { isPaid, type PlanId } from "./plans";

type Workspace = Awaited<ReturnType<NonNullable<ReturnType<typeof workspaceQuery>["queryFn"]>>>;

/** The organization the person last worked in, or their first one. */
export const currentMembership = (ws: Workspace) =>
  ws.memberships.find((m) => m.org_id === ws.profile.current_org_id) ?? ws.memberships[0];

export function useOrg() {
  const { data } = useSuspenseQuery(workspaceQuery());
  const current = currentMembership(data);
  if (!current) throw new Error("Your account has no organization yet.");
  const plan = current.organizations.plan as PlanId;
  return {
    ...data,
    org: current.organizations,
    orgId: current.org_id,
    role: current.role,
    isOwner: current.role === "owner",
    isAdmin: current.role !== "member",
    plan,
    paid: isPaid(plan),
  };
}

/** Runs a save, reports the outcome and refreshes everything the organization shows. */
export function useAct() {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const act = async (fn: () => Promise<unknown>, done?: string): Promise<boolean> => {
    setBusy(true);
    try {
      await fn();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["org"] }),
        queryClient.invalidateQueries({ queryKey: ["workspace"] }),
      ]);
      if (done) toast.success(done);
      return true;
    } catch (e) {
      toast.error(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { act, busy };
}

export const isUuid = (s: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(s);

export const appHead = (title: string) => ({
  meta: [{ title: `${title} | ReportFlow` }, { name: "robots", content: "noindex" }],
});
