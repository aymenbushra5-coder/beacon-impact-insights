import { useSuspenseQueries } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ConfirmButton, PageError, PageHeader, Stats } from "@/components/app/bits";
import { PlanColumns } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ok, portfolioQuery, teamQuery, usageQuery } from "@/lib/data";
import { PLANS, type PlanId } from "@/lib/plans";
import { appHead, useAct, useOrg } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated/plan")({
  head: () => appHead("Plan"),
  errorComponent: PageError,
  component: Plan,
});

function Plan() {
  const { orgId, plan, isOwner } = useOrg();
  const [{ data: portfolio }, { data: used }, { data: team }] = useSuspenseQueries({
    queries: [portfolioQuery(orgId), usageQuery(orgId), teamQuery(orgId)],
  });
  const { act } = useAct();
  const p = PLANS[plan];
  const own = portfolio.projects.filter((x) => !x.is_sample).length;
  const change = (id: PlanId) =>
    act(
      async () => ok(await supabase.rpc("switch_test_plan", { _org: orgId, _plan: id })),
      `You are now on the ${PLANS[id].name} plan.`,
    );
  return (
    <>
      <PageHeader
        title="Plan"
        text="ReportFlow is in testing. The owner can switch plans freely, and nothing is charged."
      />
      <div className="space-y-10">
        <Stats
          items={[
            { label: "Current plan", value: p.name },
            { label: "Your projects", value: `${own} of ${p.projects ?? "unlimited"}` },
            { label: "AI reports this month", value: `${used} of ${p.reports}` },
            { label: "Team members", value: `${team.members.length} of ${p.members}` },
          ]}
        />
        {!isOwner && (
          <p className="text-sm text-muted-foreground">
            Only the organization owner can change the plan.
          </p>
        )}
        <PlanColumns
          current={plan}
          action={(id) =>
            id === plan ? (
              <Button variant="outline" disabled>
                Your current plan
              </Button>
            ) : (
              <ConfirmButton
                variant={PLANS[id].price > p.price ? "default" : "outline"}
                size="default"
                disabled={!isOwner}
                tone="default"
                title={`Switch to ${PLANS[id].name}?`}
                text={
                  PLANS[id].price > p.price
                    ? "This is a free test switch. No payment is taken."
                    : "Your projects and reports stay. Features outside this plan are locked until you switch back."
                }
                confirm={`Switch to ${PLANS[id].name}`}
                onConfirm={() => change(id)}
              >
                Switch to {PLANS[id].name}
              </ConfirmButton>
            )
          }
        />
      </div>
    </>
  );
}
