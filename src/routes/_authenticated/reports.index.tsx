import { createFileRoute } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { PageError, PageHeader } from "@/components/app/bits";
import { GenerateDialog } from "@/components/app/generate-dialog";
import { ReportList } from "@/components/app/report-list";
import { Button } from "@/components/ui/button";
import { appHead } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated/reports/")({
  head: () => appHead("Reports"),
  errorComponent: PageError,
  component: () => (
    <>
      <PageHeader title="Reports" text="Drafts to review and final reports ready to share.">
        <GenerateDialog
          trigger={(open) => (
            <Button onClick={open}>
              <FileText /> Generate report
            </Button>
          )}
        />
      </PageHeader>
      <ReportList />
    </>
  ),
});
