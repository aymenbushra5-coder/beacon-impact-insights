import { keepPreviousData, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  ConfirmButton,
  Empty,
  Loading,
  Missing,
  PageError,
  PageHeader,
} from "@/components/app/bits";
import { COLUMN_TYPES } from "@/components/app/dataset-list";
import { RecordDialog, type FieldDef, type Values } from "@/components/app/record-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { datasetQuery, ok, PAGE_SIZE, rowsQuery } from "@/lib/data";
import { exportDataset, fileUrl } from "@/lib/export";
import { columnsOf, type Column, type ColumnType, type Row } from "@/lib/files";
import { errorText, num } from "@/lib/format";
import { appHead, isUuid, useAct, useOrg } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated/data/$datasetId")({
  head: () => appHead("Dataset"),
  errorComponent: PageError,
  component: Page,
});

function Page() {
  const { datasetId } = Route.useParams();
  return isUuid(datasetId) ? <DatasetPage key={datasetId} id={datasetId} /> : <Missing />;
}

const rowFields = (columns: Column[]): FieldDef[] =>
  columns.map((c, i) => ({ name: `c${i}`, label: c.name, type: c.type, half: true, max: 2000 }));
const toRow = (columns: Column[], v: Values): Row =>
  Object.fromEntries(
    columns.map((c, i) => {
      const s = v[`c${i}`] ?? "";
      return [c.name, s === "" ? null : c.type === "number" ? Number(s) : s];
    }),
  );

function DatasetPage({ id }: { id: string }) {
  const { orgId, paid } = useOrg();
  const { data: dataset } = useSuspenseQuery(datasetQuery(orgId, id));
  const [page, setPage] = useState(0);
  const { data, error } = useQuery({
    ...rowsQuery(orgId, id, page),
    placeholderData: keepPreviousData,
  });
  const { act } = useAct();
  const navigate = Route.useNavigate();
  if (!dataset) return <Missing />;
  if (error) throw error;
  const columns = columnsOf(dataset.columns);
  const fields = rowFields(columns);
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const save = (format: "xlsx" | "csv") => () =>
    exportDataset(dataset, format).catch((e: unknown) => toast.error(errorText(e)));

  return (
    <>
      <p className="mb-2 text-sm">
        <Link to="/data" className="text-muted-foreground hover:text-foreground">
          Data
        </Link>
      </p>
      <PageHeader
        title={dataset.name}
        text={
          <Link
            to="/projects/$projectId"
            params={{ projectId: dataset.project_id }}
            search={{ tab: "data" }}
            className="hover:underline"
          >
            {dataset.projects?.name}
          </Link>
        }
      >
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <Download /> Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem disabled={!paid} onSelect={save("xlsx")}>
              Excel{!paid && " (Pro plan)"}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={save("csv")}>CSV</DropdownMenuItem>
            {dataset.file_path && (
              <DropdownMenuItem
                onSelect={() =>
                  fileUrl(dataset.file_path!, dataset.file_name ?? "data")
                    .then((url) => window.location.assign(url))
                    .catch((e: unknown) => toast.error(errorText(e)))
                }
              >
                Original file
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        <RecordDialog
          title="Add column"
          trigger={(open) => (
            <Button variant="outline" onClick={open} disabled={columns.length >= 60}>
              Add column
            </Button>
          )}
          fields={[
            { name: "name", label: "Column name", required: true, max: 80 },
            { name: "type", label: "Holds", type: "select", options: COLUMN_TYPES },
          ]}
          initial={{ type: "text" }}
          onSubmit={async (v) => {
            const name = v["name"] ?? "";
            if (columns.some((c) => c.name === name)) {
              toast.error("This dataset already has a column with that name.");
              return false;
            }
            const next: Column[] = [...columns, { name, type: v["type"] as ColumnType }];
            return act(
              async () =>
                ok(
                  await supabase
                    .from("datasets")
                    .update({ columns: next as unknown as NonNullable<Json> })
                    .eq("id", id),
                ),
              "Column added.",
            );
          }}
        />
        <RecordDialog
          title="Add row"
          trigger={(open) => (
            <Button onClick={open}>
              <Plus /> Add row
            </Button>
          )}
          fields={fields}
          initial={{}}
          onSubmit={(v) =>
            act(
              async () =>
                ok(
                  await supabase
                    .from("dataset_rows")
                    .insert({ org_id: orgId, dataset_id: id, data: toRow(columns, v) }),
                ),
              "Row added.",
            )
          }
        />
      </PageHeader>
      {!data ? (
        <Loading />
      ) : total === 0 ? (
        <Empty title="No rows yet" text="Add the first row to start calculating." />
      ) : (
        <>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted">
                  {columns.map((c) => (
                    <TableHead
                      key={c.name}
                      className={`whitespace-nowrap px-3 ${c.type === "number" ? "text-right" : ""}`}
                    >
                      {c.name}
                    </TableHead>
                  ))}
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.map((r, n) => {
                  const row = r.data as Row;
                  const at = page * PAGE_SIZE + n + 1;
                  return (
                    <TableRow key={r.id}>
                      {columns.map((c) => (
                        <TableCell
                          key={c.name}
                          className={`max-w-64 truncate px-3 ${c.type === "number" ? "text-right" : ""}`}
                        >
                          {typeof row[c.name] === "number"
                            ? num(row[c.name] as number, 4)
                            : row[c.name]}
                        </TableCell>
                      ))}
                      <TableCell className="whitespace-nowrap text-right">
                        <RecordDialog
                          title="Edit row"
                          trigger={(open) => (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={open}
                              aria-label={`Edit row ${at}`}
                            >
                              Edit
                            </Button>
                          )}
                          fields={fields}
                          initial={Object.fromEntries(
                            columns.map((c, i) => [`c${i}`, String(row[c.name] ?? "")]),
                          )}
                          onSubmit={(v) =>
                            act(
                              async () =>
                                ok(
                                  await supabase
                                    .from("dataset_rows")
                                    .update({ data: toRow(columns, v) })
                                    .eq("id", r.id),
                                ),
                              "Row saved.",
                            )
                          }
                        />
                        <ConfirmButton
                          title="Delete this row?"
                          text="Indicators that use this dataset will be recalculated."
                          aria-label={`Delete row ${at}`}
                          onConfirm={async () => {
                            await act(
                              async () =>
                                ok(await supabase.from("dataset_rows").delete().eq("id", r.id)),
                              "Row deleted.",
                            );
                            if (data.rows.length === 1 && page > 0) setPage(page - 1);
                          }}
                        >
                          Delete
                        </ConfirmButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
            <span>
              {num(total)} rows, page {page + 1} of {pages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page + 1 >= pages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
      <div className="mt-10 border-t pt-5">
        <ConfirmButton
          variant="outline"
          title="Delete this dataset?"
          text={`"${dataset.name}" and its ${num(total)} rows will be deleted. Indicators that use it will have no value until you choose another source.`}
          confirm="Delete dataset"
          onConfirm={() =>
            act(async () => {
              ok(await supabase.from("datasets").delete().eq("id", id));
              if (dataset.file_path)
                await supabase.storage.from("project-files").remove([dataset.file_path]);
              await navigate({ to: "/data" });
            }, "Dataset deleted.")
          }
        >
          Delete dataset
        </ConfirmButton>
      </div>
    </>
  );
}
