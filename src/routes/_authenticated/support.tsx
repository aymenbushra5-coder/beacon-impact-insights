import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageError, PageHeader, Section } from "@/components/app/bits";
import { Fields, type Values } from "@/components/app/record-dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ok, supportQuery } from "@/lib/data";
import { day } from "@/lib/format";
import { appHead, useAct, useOrg } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated/support")({
  head: () => appHead("Support"),
  errorComponent: PageError,
  component: Support,
});

function Support() {
  const { orgId, plan } = useOrg();
  const { data } = useSuspenseQuery(supportQuery(orgId));
  const { act, busy } = useAct();
  const [values, setValues] = useState<Values>({});
  return (
    <>
      <PageHeader
        title="Support"
        text={
          plan === "organization"
            ? "Requests from your organization are marked as priority."
            : "Tell us what you need help with."
        }
      />
      <div className="grid gap-12 lg:grid-cols-2">
        <Section title="New request">
          <form
            className="space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              const sent = await act(
                async () =>
                  ok(
                    await supabase.from("support_requests").insert({
                      org_id: orgId,
                      subject: (values["subject"] ?? "").trim(),
                      message: (values["message"] ?? "").trim(),
                    }),
                  ),
                "Your request was received.",
              );
              if (sent) setValues({});
            }}
          >
            <Fields
              fields={[
                { name: "subject", label: "Subject", required: true, max: 160 },
                {
                  name: "message",
                  label: "Message",
                  type: "textarea",
                  required: true,
                  max: 4000,
                },
              ]}
              values={values}
              onChange={setValues}
            />
            <Button disabled={busy}>{busy ? "Sending…" : "Send request"}</Button>
          </form>
        </Section>
        <Section title="Your organization's requests">
          {data.length ? (
            <ul className="divide-y text-sm">
              {data.map((r) => (
                <li key={r.id} className="py-3">
                  <p className="font-medium">{r.subject}</p>
                  <p className="text-xs text-muted-foreground">
                    {[
                      r.status === "open" ? "Open" : "Closed",
                      r.priority === "priority" ? "priority" : null,
                      day(r.created_at),
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No requests yet.</p>
          )}
        </Section>
      </div>
    </>
  );
}
