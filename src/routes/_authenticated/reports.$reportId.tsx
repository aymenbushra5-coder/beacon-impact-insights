import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmButton, Missing, PageError, Status } from "@/components/app/bits";
import { RecordDialog } from "@/components/app/record-dialog";
import { ReportView } from "@/components/app/report-view";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import type { Json, TablesUpdate } from "@/integrations/supabase/types";
import { ok, reportQuery } from "@/lib/data";
import { exportPdf, exportReportData, type Branding } from "@/lib/export";
import { errorText } from "@/lib/format";
import { appHead, isUuid, useAct, useOrg } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated/reports/$reportId")({
  head: () => appHead("Report"),
  errorComponent: PageError,
  component: Page,
});

function Page() {
  const { reportId } = Route.useParams();
  return isUuid(reportId) ? <ReportPage key={reportId} id={reportId} /> : <Missing />;
}

function ReportPage({ id }: { id: string }) {
  const { orgId, org, plan, paid } = useOrg();
  const { data: report } = useSuspenseQuery(reportQuery(orgId, id));
  const { act, busy } = useAct();
  const navigate = Route.useNavigate();
  const [exporting, setExporting] = useState(false);
  if (!report) return <Missing />;
  const branded = plan === "organization";
  const brand: Branding = {
    color: (branded && org.brand_color) || "#14285a",
    logoPath: branded ? org.logo_path : null,
    footer: branded ? org.report_footer : null,
  };
  const update = (row: TablesUpdate<"reports">, done: string) =>
    act(async () => ok(await supabase.from("reports").update(row).eq("id", id)), done);
  const save = async (work: () => Promise<unknown>) => {
    setExporting(true);
    try {
      await work();
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setExporting(false);
    }
  };
  const isFinal = report.status === "final";
  return (
    <>
      <div className="no-print mb-6 flex flex-wrap items-center gap-2">
        <Link to="/reports" className="text-sm text-muted-foreground hover:text-foreground">
          Reports
        </Link>
        <span className="ml-2 mr-auto">
          <Status value={report.status} />
        </span>
        <ConfirmButton
          size="default"
          title="Delete this report?"
          text={`"${report.title}" will be permanently deleted.`}
          onConfirm={() =>
            act(async () => {
              ok(await supabase.from("reports").delete().eq("id", id));
              await navigate({ to: "/reports" });
            }, "Report deleted.")
          }
        >
          Delete
        </ConfirmButton>
        <RecordDialog
          title="Rename report"
          trigger={(open) => (
            <Button variant="ghost" onClick={open}>
              Rename
            </Button>
          )}
          fields={[{ name: "title", label: "Title", required: true, max: 240 }]}
          initial={{ title: report.title }}
          onSubmit={(v) => update({ title: v["title"] ?? report.title }, "Title saved.")}
        />
        <Button
          variant="outline"
          disabled={busy}
          onClick={() =>
            update(
              { status: isFinal ? "draft" : "final" },
              isFinal ? "Moved back to draft." : "Marked as final.",
            )
          }
        >
          {isFinal ? "Back to draft" : "Mark as final"}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button disabled={exporting}>
              <Download /> {exporting ? "Preparing…" : "Export"}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              disabled={!paid}
              onSelect={() =>
                save(async () => {
                  if (await exportPdf(report, brand)) return;
                  toast.info("Choose “Save as PDF” in the print window to keep this text as it is.");
                  setTimeout(() => window.print(), 400);
                })
              }
            >
              PDF report{!paid && " (Pro plan)"}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!paid}
              onSelect={() => save(() => exportReportData(report, "xlsx"))}
            >
              Excel workbook{!paid && " (Pro plan)"}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => save(() => exportReportData(report, "csv"))}>
              Indicators, CSV
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <ReportView
        report={report}
        brand={brand}
        onSave={(sections) =>
          update({ sections: sections as unknown as NonNullable<Json> }, "Section saved.")
        }
      />
    </>
  );
}
