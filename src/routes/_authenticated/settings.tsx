import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmButton, Locked, PageError, PageHeader, Section } from "@/components/app/bits";
import { Fields, type FieldDef, type Values } from "@/components/app/record-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { ok } from "@/lib/data";
import { fileUrl } from "@/lib/export";
import { ORG_TYPES } from "@/lib/org-types";
import { appHead, useAct, useOrg } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => appHead("Settings"),
  errorComponent: PageError,
  component: SettingsPage,
});

function SaveForm({
  fields,
  initial,
  onSave,
  done,
  disabled = false,
}: {
  fields: FieldDef[];
  initial: Values;
  onSave: (v: Values) => Promise<unknown>;
  done: string;
  disabled?: boolean;
}) {
  const [values, setValues] = useState(initial);
  const { act, busy } = useAct();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void act(() => onSave(values), done);
      }}
    >
      <fieldset disabled={disabled} className="space-y-5">
        <Fields fields={fields} values={values} onChange={setValues} />
        {!disabled && <Button disabled={busy}>{busy ? "Saving…" : "Save"}</Button>}
      </fieldset>
    </form>
  );
}

function PasswordForm() {
  const { act, busy } = useAct();
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        const saved = await act(async () => {
          const { error } = await supabase.auth.updateUser({
            password: String(data.get("new")),
            current_password: String(data.get("current")),
          });
          if (error) throw error;
        }, "Password changed.");
        if (saved) form.reset();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="current-password">Current password</Label>
          <Input
            id="current-password"
            name="current"
            type="password"
            required
            autoComplete="current-password"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            name="new"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
          />
        </div>
      </div>
      <Button disabled={busy}>{busy ? "Saving…" : "Change password"}</Button>
    </form>
  );
}

function BrandingForm() {
  const { org, orgId } = useOrg();
  const { act, busy } = useAct();
  const input = useRef<HTMLInputElement>(null);
  const [color, setColor] = useState(org.brand_color ?? "#14285a");
  const [footer, setFooter] = useState(org.report_footer ?? "");
  const { data: logo } = useQuery({
    queryKey: ["logo", org.logo_path],
    queryFn: () => fileUrl(org.logo_path ?? ""),
    enabled: !!org.logo_path,
    staleTime: 30 * 60_000,
  });
  const bucket = supabase.storage.from("project-files");
  const setLogo = (file: File | null) => {
    if (file && (!["image/png", "image/jpeg"].includes(file.type) || file.size > 2 * 1024 * 1024)) {
      toast.error("Choose a PNG or JPG image up to 2 MB.");
      return;
    }
    void act(
      async () => {
        const path = file
          ? `${orgId}/branding/${crypto.randomUUID()}.${file.type === "image/png" ? "png" : "jpg"}`
          : null;
        if (file && path) ok(await bucket.upload(path, file, { contentType: file.type }));
        ok(await supabase.from("organizations").update({ logo_path: path }).eq("id", orgId));
        if (org.logo_path) await bucket.remove([org.logo_path]);
      },
      file ? "Logo saved." : "Logo removed.",
    );
  };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-16 w-40 items-center justify-center rounded-md border p-2">
          {logo ? (
            <img src={logo} alt="Your logo" className="max-h-full max-w-full object-contain" />
          ) : (
            <span className="text-xs text-muted-foreground">No logo yet</span>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg"
          aria-label="Logo image"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) setLogo(f);
          }}
        />
        <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>
          {org.logo_path ? "Replace logo" : "Upload logo"}
        </Button>
        {org.logo_path && (
          <Button variant="ghost" disabled={busy} onClick={() => setLogo(null)}>
            Remove
          </Button>
        )}
      </div>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void act(
            async () =>
              ok(
                await supabase
                  .from("organizations")
                  .update({ brand_color: color, report_footer: footer.trim() || null })
                  .eq("id", orgId),
              ),
            "Report style saved.",
          );
        }}
      >
        <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
          <div className="space-y-1.5">
            <Label htmlFor="brand-color">Report color</Label>
            <Input
              id="brand-color"
              type="color"
              className="cursor-pointer p-1"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="brand-footer">Text at the foot of each page</Label>
            <Input
              id="brand-footer"
              maxLength={200}
              value={footer}
              onChange={(e) => setFooter(e.target.value)}
            />
          </div>
        </div>
        <Button disabled={busy}>Save report style</Button>
      </form>
    </div>
  );
}

function SettingsPage() {
  const { profile, org, orgId, isAdmin, plan, hasPassword } = useOrg();
  const { act } = useAct();
  return (
    <>
      <PageHeader title="Settings" text={profile.email ?? undefined} />
      <div className="max-w-3xl space-y-12">
        <Section title="Your profile">
          <SaveForm
            fields={[
              { name: "full_name", label: "Name", required: true, max: 120, half: true },
              { name: "job_title", label: "Job title", max: 120, half: true },
            ]}
            initial={{ full_name: profile.full_name ?? "", job_title: profile.job_title ?? "" }}
            done="Profile saved."
            onSave={async (v) =>
              ok(
                await supabase
                  .from("profiles")
                  .update({
                    full_name: v["full_name"]?.trim() || null,
                    job_title: v["job_title"]?.trim() || null,
                  })
                  .eq("id", profile.id),
              )
            }
          />
        </Section>
        {hasPassword && (
          <Section title="Password">
            <PasswordForm />
          </Section>
        )}
        <Section
          title="Organization"
          {...(isAdmin ? {} : { text: "Only owners and admins can change these details." })}
        >
          <SaveForm
            key={orgId}
            disabled={!isAdmin}
            fields={[
              { name: "name", label: "Organization name", required: true, max: 120 },
              { name: "org_type", label: "Type", type: "select", options: ORG_TYPES },
              { name: "country", label: "Country", max: 80, half: true },
              { name: "website", label: "Website", max: 200, half: true },
            ]}
            initial={{
              name: org.name,
              org_type: org.org_type,
              country: org.country ?? "",
              website: org.website ?? "",
            }}
            done="Organization saved."
            onSave={async (v) =>
              ok(
                await supabase
                  .from("organizations")
                  .update({
                    name: (v["name"] ?? "").trim(),
                    org_type: v["org_type"] || "ngo",
                    country: v["country"]?.trim() || null,
                    website: v["website"]?.trim() || null,
                  })
                  .eq("id", orgId),
              )
            }
          />
        </Section>
        {isAdmin && (
          <Section title="Report branding">
            {plan === "organization" ? (
              <BrandingForm key={orgId} />
            ) : (
              <Locked
                plan="organization"
                title="Put your brand on every report"
                text="Add your logo, color and footer to reports and PDF exports."
              />
            )}
          </Section>
        )}
        {isAdmin && (
          <Section title="Sample projects">
            <p className="mb-4 text-sm text-muted-foreground">
              Restore the three sample projects to their starting state. Your own projects are not
              changed.
            </p>
            <ConfirmButton
              variant="outline"
              size="default"
              tone="default"
              title="Restore the sample projects?"
              text="Changes you made to sample projects, and the reports generated from them, will be deleted."
              confirm="Restore samples"
              onConfirm={() =>
                act(
                  async () => ok(await supabase.rpc("reload_sample_data", { _org: orgId })),
                  "Sample projects restored.",
                )
              }
            >
              Restore sample projects
            </ConfirmButton>
          </Section>
        )}
      </div>
    </>
  );
}
