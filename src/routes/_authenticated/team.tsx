import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { UserPlus } from "lucide-react";
import {
  ConfirmButton,
  Locked,
  PageError,
  PageHeader,
  Pick,
  Section,
} from "@/components/app/bits";
import { RecordDialog } from "@/components/app/record-dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ok, teamQuery } from "@/lib/data";
import { day, label, options } from "@/lib/format";
import { PLANS } from "@/lib/plans";
import { appHead, useAct, useOrg } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated/team")({
  head: () => appHead("Team"),
  errorComponent: PageError,
  component: Team,
});

function Team() {
  const { orgId, org, plan, isAdmin, isOwner, profile } = useOrg();
  const { data } = useSuspenseQuery(teamQuery(orgId));
  const { act, busy } = useAct();
  const roles = isOwner ? options("member", "admin") : options("member");
  return (
    <>
      <PageHeader
        title="Team"
        text={`${data.members.length} of ${PLANS[plan].members} team places used in ${org.name}.`}
      >
        {isAdmin && plan === "organization" && (
          <RecordDialog
            title="Invite a team member"
            text="ReportFlow does not email invitations yet. Tell the person to sign up or log in with this address, and the invitation will be waiting."
            submit="Create invitation"
            trigger={(open) => (
              <Button onClick={open}>
                <UserPlus /> Invite
              </Button>
            )}
            fields={[
              { name: "email", label: "Email", type: "email", required: true, max: 255 },
              { name: "role", label: "Role", type: "select", options: roles },
            ]}
            initial={{ role: "member" }}
            onSubmit={(v) =>
              act(
                async () => {
                  const { error } = await supabase
                    .from("organization_invites")
                    .insert({
                      org_id: orgId,
                      email: (v["email"] ?? "").toLowerCase(),
                      role: v["role"] || "member",
                    });
                  if (error)
                    throw new Error(
                      error.code === "23505" ? "This person is already invited." : error.message,
                    );
                },
                "Invitation created. Ask them to log in with that address.",
              )
            }
          />
        )}
      </PageHeader>
      <div className="space-y-10">
        {plan !== "organization" && (
          <Locked
            plan="organization"
            title="Work together on projects"
            text="Invite up to 25 people, with roles for admins and members."
          />
        )}
        <Section title="Members">
          <ul className="divide-y">
            {data.members.map((m) => {
              const me = m.user_id === profile.id;
              const name = m.profiles?.full_name || m.profiles?.email || "Team member";
              const canRemove =
                m.role !== "owner" && (me || isOwner || (isAdmin && m.role === "member"));
              return (
                <li
                  key={m.user_id}
                  className="flex flex-col gap-3 py-4 text-sm sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {name}
                      {me && <span className="font-normal text-muted-foreground"> (you)</span>}
                    </p>
                    <p className="truncate text-muted-foreground">
                      {[m.profiles?.job_title, m.profiles?.email].filter(Boolean).join(", ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {isOwner && m.role !== "owner" ? (
                      <Pick
                        label={`Role of ${name}`}
                        value={m.role}
                        onChange={(role) =>
                          void act(
                            async () =>
                              ok(
                                await supabase
                                  .from("organization_members")
                                  .update({ role })
                                  .eq("org_id", orgId)
                                  .eq("user_id", m.user_id),
                              ),
                            "Role changed.",
                          )
                        }
                        items={options("member", "admin")}
                        className="w-28"
                      />
                    ) : (
                      <span className="text-muted-foreground">{label(m.role)}</span>
                    )}
                    {canRemove && (
                      <ConfirmButton
                        title={me ? `Leave ${org.name}?` : `Remove ${name}?`}
                        text={
                          me
                            ? "You will lose access to its projects, data and reports."
                            : "They will lose access to this organization's projects, data and reports."
                        }
                        confirm={me ? "Leave" : "Remove"}
                        onConfirm={() =>
                          act(
                            async () =>
                              ok(
                                await supabase
                                  .from("organization_members")
                                  .delete()
                                  .eq("org_id", orgId)
                                  .eq("user_id", m.user_id),
                              ),
                            me ? `You left ${org.name}.` : "Team member removed.",
                          )
                        }
                      >
                        {me ? "Leave" : "Remove"}
                      </ConfirmButton>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
        {data.invites.length > 0 && (
          <Section title="Waiting to join">
            <ul className="divide-y text-sm">
              {data.invites.map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{i.email}</p>
                    <p className="text-muted-foreground">
                      {label(i.role)}, invited {day(i.created_at)}
                    </p>
                  </div>
                  {isAdmin && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        act(
                          async () =>
                            ok(await supabase.from("organization_invites").delete().eq("id", i.id)),
                          "Invitation cancelled.",
                        )
                      }
                    >
                      Cancel invitation
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}
        <Section title="What each role can do">
          <dl className="grid gap-5 text-sm sm:grid-cols-3">
            {[
              ["Member", "Work on projects, data and reports."],
              ["Admin", "Also delete projects, invite members and edit organization settings."],
              ["Owner", "Also change roles and the plan."],
            ].map(([r, t]) => (
              <div key={r}>
                <dt className="font-medium">{r}</dt>
                <dd className="mt-1 text-muted-foreground">{t}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </div>
    </>
  );
}
