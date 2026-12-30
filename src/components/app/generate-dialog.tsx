import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Check, Loader2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { portfolioQuery, usageQuery } from "@/lib/data";
import { errorText } from "@/lib/format";
import { PLANS } from "@/lib/plans";
import { REPORT_TYPES, sectionKeys, sectionTitle, type ReportType } from "@/lib/report-schema";
import { useOrg } from "@/lib/workspace";
import { cn } from "@/lib/utils";
import { Pick } from "./bits";

type Message =
  | { type: "started" }
  | { type: "section"; key: string }
  | { type: "done"; id: string; demo: boolean; requestedDemo: boolean }
  | { type: "error"; message: string };

async function generate(
  input: { projectId: string; type: ReportType; instructions: string; demo: boolean },
  onSection: (key: string) => void,
) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/generate-report", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session?.access_token ?? ""}`,
    },
    body: JSON.stringify(input),
  });
  if (!res.ok || !res.body) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message ?? "The report could not be started. Please try again.");
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    buffer += value ?? "";
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line) continue;
      const m = JSON.parse(line) as Message;
      if (m.type === "section") onSection(m.key);
      if (m.type === "error") throw new Error(m.message);
      if (m.type === "done") return m;
    }
    if (done)
      throw new Error("The connection was lost. Check your reports list before trying again.");
  }
}

export function GenerateDialog({
  projectId,
  trigger,
}: {
  projectId?: string;
  trigger: (open: () => void) => ReactNode;
}) {
  const { orgId, plan, paid } = useOrg();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const { data: portfolio } = useQuery({ ...portfolioQuery(orgId), enabled: open });
  const { data: used } = useQuery({ ...usageQuery(orgId), enabled: open });
  const [picked, setPicked] = useState(projectId ?? "");
  const [type, setType] = useState<ReportType>("donor");
  const [instructions, setInstructions] = useState("");
  const [demo, setDemo] = useState(false);
  const [writing, setWriting] = useState<string[] | null>(null);
  const [error, setError] = useState("");

  const left = used === undefined ? null : Math.max(0, PLANS[plan].reports - used);
  const chosen = picked || portfolio?.projects[0]?.id || "";

  const run = async () => {
    setError("");
    setWriting([]);
    try {
      const done = await generate(
        { projectId: chosen, type, instructions: paid ? instructions.trim() : "", demo },
        (key) => setWriting((w) => [...(w ?? []), key]),
      );
      if (done.demo && !done.requestedDemo)
        toast.warning("The AI is not available right now, so this is a demo report.");
      else toast.success("Your report is ready to review.");
      setOpen(false);
      await navigate({ to: "/reports/$reportId", params: { reportId: done.id } });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setWriting(null);
      void queryClient.invalidateQueries({ queryKey: ["org", orgId] });
    }
  };

  return (
    <>
      {trigger(() => {
        setError("");
        setOpen(true);
      })}
      <Dialog open={open} onOpenChange={(o) => !writing && setOpen(o)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{writing ? "Writing your report" : "Generate a report"}</DialogTitle>
            <DialogDescription>
              {writing
                ? "This usually takes a minute or two. Keep this window open."
                : "The report is written only from what you recorded for the project."}
            </DialogDescription>
          </DialogHeader>
          {writing ? (
            <ol className="space-y-2.5 text-sm" aria-live="polite">
              {sectionKeys(type).map((k) => {
                const at = writing.indexOf(k);
                const current = at >= 0 && at === writing.length - 1;
                return (
                  <li
                    key={k}
                    className={cn("flex items-center gap-2.5", at < 0 && "text-muted-foreground")}
                  >
                    {current || (writing.length === 0 && k === "executive_summary") ? (
                      <Loader2 className="size-4 animate-spin text-primary" aria-hidden />
                    ) : at >= 0 ? (
                      <Check className="size-4 text-success" aria-hidden />
                    ) : (
                      <span className="mx-1 size-2 rounded-full bg-border" aria-hidden />
                    )}
                    {sectionTitle(k)}
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="space-y-5">
              {!projectId && (
                <div className="space-y-1.5">
                  <Label htmlFor="gen-project">Project</Label>
                  <Pick
                    id="gen-project"
                    value={chosen}
                    onChange={setPicked}
                    items={(portfolio?.projects ?? []).map((p) => ({ value: p.id, label: p.name }))}
                    placeholder="Choose a project"
                  />
                </div>
              )}
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Kind of report</legend>
                <RadioGroup
                  value={type}
                  onValueChange={(v) => setType(v as ReportType)}
                  className="gap-0 divide-y rounded-md border"
                >
                  {REPORT_TYPES.map((t) => {
                    const locked = !paid && t.value !== "donor";
                    return (
                      <Label
                        key={t.value}
                        className={cn(
                          "flex items-start gap-3 p-3 font-normal",
                          locked ? "text-muted-foreground" : "cursor-pointer",
                        )}
                      >
                        <RadioGroupItem value={t.value} disabled={locked} className="mt-0.5" />
                        <span>
                          <span className="font-medium">
                            {t.title}
                            {locked && " (Pro plan)"}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {t.text}
                          </span>
                        </span>
                      </Label>
                    );
                  })}
                </RadioGroup>
              </fieldset>
              {paid ? (
                <div className="space-y-1.5">
                  <Label htmlFor="gen-notes">
                    Your instructions{" "}
                    <span className="font-normal text-muted-foreground">(optional)</span>
                  </Label>
                  <Textarea
                    id="gen-notes"
                    rows={3}
                    maxLength={1000}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="For example: focus on the training results, and keep the tone formal."
                  />
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Narrative and visual reports, and your own instructions, are part of the{" "}
                  <Link to="/plan" className="text-primary underline underline-offset-2">
                    Pro plan
                  </Link>
                  .
                </p>
              )}
              <div className="flex items-start gap-3">
                <Switch id="gen-demo" checked={demo} onCheckedChange={setDemo} />
                <div>
                  <Label htmlFor="gen-demo">Demo mode</Label>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Fills a template with your figures without using AI. The report is labelled as
                    demo content and does not count towards your limit.
                  </p>
                </div>
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <p className="text-xs text-muted-foreground">
                  {left === null
                    ? "Checking your plan…"
                    : `${left} of ${PLANS[plan].reports} AI reports left this month`}
                </p>
                <Button onClick={run} disabled={!chosen || (!demo && left === 0)}>
                  {demo ? "Create demo report" : "Generate report"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
