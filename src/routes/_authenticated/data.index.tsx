import { createFileRoute } from "@tanstack/react-router";
import { PageError, PageHeader } from "@/components/app/bits";
import { AddData, DatasetList } from "@/components/app/dataset-list";
import { appHead } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated/data/")({
  head: () => appHead("Data"),
  errorComponent: PageError,
  component: () => (
    <>
      <PageHeader
        title="Data"
        text="Survey results, registers and records, kept with their project."
      >
        <AddData />
      </PageHeader>
      <DatasetList />
    </>
  ),
});
