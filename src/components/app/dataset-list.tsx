import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Plus, Upload, X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { datasetsQuery, must, ok, portfolioQuery, rowCount } from "@/lib/data";
import {
  columnsOf,
  MAX_ROWS,
  readFile,
  toTable,
  type Column,
  type ColumnType,
  type ParsedTable,
} from "@/lib/files";
import { day, errorText, num } from "@/lib/format";
import { useAct, useOrg } from "@/lib/workspace";
import { Empty, Pick } from "./bits";

export const COLUMN_TYPES = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
];

function useProjectPick(projectId?: string) {
  const { orgId } = useOrg();
  const { data } = useSuspenseQuery(portfolioQuery(orgId));
  const [picked, setPicked] = useState("");
  const project = projectId ?? (picked || data.projects[0]?.id || "");
  const field = projectId ? null : (
    <div className="space-y-1.5">
      <Label htmlFor="data-project">Project</Label>
      <Pick
        id="data-project"
        value={project}
        onChange={setPicked}
        items={data.projects.map((p) => ({ value: p.id, label: p.name }))}
      />
    </div>
  );
  return { project, field, orgId };
}

function UploadButton({ projectId }: { projectId?: string }) {
  const { project, field, orgId } = useProjectPick(projectId);
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { act, busy } = useAct();
  const [file, setFile] = useState<File | null>(null);
  const [sheets, setSheets] = useState<{ name: string; matrix: unknown[][] }[]>([]);
  const [sheet, setSheet] = useState("0");
  const [table, setTable] = useState<ParsedTable | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);

  const choose = (list: typeof sheets, index: string) => {
    setSheet(index);
    setError("");
    try {
      setTable(toTable(list[Number(index)]?.matrix ?? []));
    } catch (e) {
      setTable(null);
      setError(errorText(e));
    }
  };
  const read = async (f: File) => {
    setReading(true);
    try {
      const list = await readFile(f);
      if (!list.length) throw new Error("This file is empty.");
      setSheets(list);
      setFile(f);
      setName(f.name.replace(/\.[^.]+$/, "").slice(0, 160));
      choose(list, "0");
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setReading(false);
    }
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!file || !table) return;
    void act(
      async () => {
        const ext = file.name.toLowerCase().endsWith(".csv") ? "csv" : "xlsx";
        const path = `${orgId}/${project}/${crypto.randomUUID()}.${ext}`;
        const bucket = supabase.storage.from("project-files");
        ok(await bucket.upload(path, file));
        let id: string | null = null;
        try {
          id = must(
            await supabase
              .from("datasets")
              .insert({
                org_id: orgId,
                project_id: project,
                name: name.trim(),
                source: "upload",
                columns: table.columns as unknown as NonNullable<Json>,
                file_path: path,
                file_name: file.name.slice(0, 200),
              })
              .select("id")
              .single(),
          ).id;
          for (let at = 0; at < table.rows.length; at += 500)
            ok(
              await supabase.from("dataset_rows").insert(
                table.rows.slice(at, at + 500).map((data, i) => ({
                  org_id: orgId,
                  dataset_id: id!,
                  position: at + i,
                  data,
                })),
              ),
            );
        } catch (err) {
          // A half-saved upload would give wrong totals, so undo it.
          if (id) await supabase.from("datasets").delete().eq("id", id);
          await bucket.remove([path]);
          throw err;
        }
        setFile(null);
        await navigate({ to: "/data/$datasetId", params: { datasetId: id } });
      },
      `${table.rows.length} rows added.`,
    );
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        accept=".csv,.xlsx"
        aria-label="Excel or CSV file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void read(f);
        }}
      />
      <Button onClick={() => input.current?.click()} disabled={reading || !project}>
        <Upload /> {reading ? "Reading…" : "Upload Excel or CSV"}
      </Button>
      <Dialog open={!!file} onOpenChange={(o) => !o && !busy && setFile(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Check your data</DialogTitle>
            <DialogDescription>
              {table
                ? `${num(table.rows.length)} rows and ${table.columns.length} columns in ${file?.name}.`
                : file?.name}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="min-w-0 space-y-5">
            {field}
            <div className="space-y-1.5">
              <Label htmlFor="data-name">Dataset name</Label>
              <Input
                id="data-name"
                required
                maxLength={160}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            {sheets.length > 1 && (
              <div className="space-y-1.5">
                <Label htmlFor="data-sheet">Sheet</Label>
                <Pick
                  id="data-sheet"
                  value={sheet}
                  onChange={(v) => choose(sheets, v)}
                  items={sheets.map((s, i) => ({ value: String(i), label: s.name }))}
                />
              </div>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {table && (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {table.columns.map((c) => (
                        <TableHead key={c.name} className="whitespace-nowrap px-3 py-2">
                          <span className="block text-foreground">{c.name}</span>
                          <span className="text-xs font-normal capitalize">{c.type}</span>
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {table.rows.slice(0, 5).map((r, i) => (
                      <TableRow key={i}>
                        {table.columns.map((c) => (
                          <TableCell key={c.name} className="max-w-48 truncate px-3">
                            {r[c.name]}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setFile(null)}
              >
                Cancel
              </Button>
              <Button disabled={!table || busy}>{busy ? "Saving…" : "Save dataset"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ManualButton({ projectId }: { projectId?: string }) {
  const { project, field, orgId } = useProjectPick(projectId);
  const navigate = useNavigate();
  const { act, busy } = useAct();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [columns, setColumns] = useState<Column[]>([]);
  const change = (i: number, c: Partial<Column>) =>
    setColumns((all) => all.map((x, n) => (n === i ? { ...x, ...c } : x)));
  const save = (e: FormEvent) => {
    e.preventDefault();
    const clean = columns.map((c) => ({ ...c, name: c.name.trim() }));
    if (new Set(clean.map((c) => c.name)).size < clean.length) {
      toast.error("Each column needs its own name.");
      return;
    }
    void act(async () => {
      const { id } = must(
        await supabase
          .from("datasets")
          .insert({ org_id: orgId, project_id: project, name: name.trim(), columns: clean })
          .select("id")
          .single(),
      );
      setOpen(false);
      await navigate({ to: "/data/$datasetId", params: { datasetId: id } });
    }, "Dataset created. Add your first row.");
  };
  return (
    <>
      <Button
        variant="outline"
        disabled={!project}
        onClick={() => {
          setName("");
          setColumns([
            { name: "Location", type: "text" },
            { name: "People reached", type: "number" },
            { name: "Date", type: "date" },
          ]);
          setOpen(true);
        }}
      >
        <Plus /> Enter manually
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New dataset</DialogTitle>
            <DialogDescription>Name the columns first, then add rows one by one.</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-5">
            {field}
            <div className="space-y-1.5">
              <Label htmlFor="manual-name">Dataset name</Label>
              <Input
                id="manual-name"
                required
                maxLength={160}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <fieldset className="space-y-2">
              <legend className="mb-1.5 text-sm font-medium">Columns</legend>
              {columns.map((c, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    required
                    maxLength={80}
                    aria-label={`Column ${i + 1} name`}
                    value={c.name}
                    onChange={(e) => change(i, { name: e.target.value })}
                  />
                  <Pick
                    label={`Column ${i + 1} type`}
                    value={c.type}
                    onChange={(v) => change(i, { type: v as ColumnType })}
                    items={COLUMN_TYPES}
                    className="w-28 shrink-0"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="shrink-0"
                    aria-label={`Remove column ${i + 1}`}
                    disabled={columns.length === 1}
                    onClick={() => setColumns((all) => all.filter((_, n) => n !== i))}
                  >
                    <X />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={columns.length >= 60}
                onClick={() => setColumns((all) => [...all, { name: "", type: "text" }])}
              >
                <Plus /> Add column
              </Button>
            </fieldset>
            <DialogFooter>
              <Button disabled={busy}>{busy ? "Saving…" : "Create dataset"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export const AddData = (props: { projectId?: string }) => (
  <>
    <ManualButton {...props} />
    <UploadButton {...props} />
  </>
);

export function DatasetList({ projectId }: { projectId?: string }) {
  const { orgId } = useOrg();
  const { data } = useSuspenseQuery(datasetsQuery(orgId, projectId));
  return (
    <>
      {projectId && (
        <div className="mb-5 flex flex-wrap gap-2">
          <AddData projectId={projectId} />
        </div>
      )}
      {data.length ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-44 pl-0">Dataset</TableHead>
              {!projectId && <TableHead className="min-w-44">Project</TableHead>}
              <TableHead className="text-right">Rows</TableHead>
              <TableHead className="text-right">Columns</TableHead>
              <TableHead>Added</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((d) => (
              <TableRow key={d.id}>
                <TableCell className="py-3 pl-0">
                  <Link
                    to="/data/$datasetId"
                    params={{ datasetId: d.id }}
                    className="font-medium hover:underline"
                  >
                    {d.name}
                  </Link>
                  {d.file_name && (
                    <span className="block text-xs text-muted-foreground">{d.file_name}</span>
                  )}
                </TableCell>
                {!projectId && (
                  <TableCell className="text-muted-foreground">{d.projects?.name}</TableCell>
                )}
                <TableCell className="text-right">{num(rowCount(d))}</TableCell>
                <TableCell className="text-right">{columnsOf(d.columns).length}</TableCell>
                <TableCell className="whitespace-nowrap">{day(d.created_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <Empty
          title="No datasets yet"
          text={`Upload an Excel or CSV file with a header row and up to ${num(MAX_ROWS)} rows, or enter data by hand.`}
        />
      )}
    </>
  );
}
