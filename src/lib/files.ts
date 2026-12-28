export type ColumnType = "text" | "number" | "date";
export interface Column {
  name: string;
  type: ColumnType;
}
export type Cell = string | number | null;
export type Row = Record<string, Cell>;
export interface ParsedTable {
  columns: Column[];
  rows: Row[];
}

export const MAX_ROWS = 5000;
const MAX_COLUMNS = 60;
const MAX_BYTES = 10 * 1024 * 1024;

const text = (v: unknown): string => {
  if (v == null) return "";
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? "" : v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if ("result" in v) return text(v.result);
    if ("richText" in v && Array.isArray(v.richText))
      return v.richText.map((p: { text?: string }) => p.text ?? "").join("");
    if ("text" in v) return text(v.text);
    return "";
  }
  return String(v).trim();
};

const NUMBER = /^-?(\d+|\d{1,3}(,\d{3})+)(\.\d+)?%?$/;
const isNumber = (s: string) => NUMBER.test(s) && !/^-?0\d/.test(s);
export const toNumber = (s: string) => Number(s.replace(/[,%]/g, ""));

export function toTable(matrix: unknown[][]): ParsedTable {
  const lines = matrix.map((r) => Array.from(r, text)).filter((r) => r.some(Boolean));
  const [head, ...body] = lines;
  if (!head || !body.length)
    throw new Error("The file needs a header row and at least one row of data.");
  if (body.length > MAX_ROWS)
    throw new Error(
      `This file has ${body.length} rows. Each upload can hold ${MAX_ROWS}; split it into parts.`,
    );
  const width = Math.max(head.length, ...body.map((r) => r.length));
  if (width > MAX_COLUMNS) throw new Error(`Each upload can hold ${MAX_COLUMNS} columns.`);
  const used = new Set<string>();
  const columns: Column[] = Array.from({ length: width }, (_, i) => {
    const base = (head[i] || `Column ${i + 1}`).slice(0, 80);
    let name = base;
    for (let n = 2; used.has(name); n++) name = `${base} ${n}`;
    used.add(name);
    const values = body.map((r) => r[i] ?? "").filter(Boolean);
    const type: ColumnType =
      values.length && values.every(isNumber)
        ? "number"
        : values.length && values.every((v) => /^\d{4}-\d{2}-\d{2}$/.test(v))
          ? "date"
          : "text";
    return { name, type };
  });
  const rows = body.map((r) =>
    Object.fromEntries(
      columns.map((c, i): [string, Cell] => {
        const v = r[i] ?? "";
        return [c.name, v === "" ? null : c.type === "number" ? toNumber(v) : v.slice(0, 2000)];
      }),
    ),
  );
  return { columns, rows };
}

/** Reads a CSV or .xlsx file in the browser. Returns one entry per sheet. */
export async function readFile(file: File): Promise<{ name: string; matrix: unknown[][] }[]> {
  if (file.size > MAX_BYTES) throw new Error("Files can be up to 10 MB.");
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext === "csv") {
    const Papa = (await import("papaparse")).default;
    const out = Papa.parse<string[]>((await file.text()).replace(/^\uFEFF/, ""), {
      skipEmptyLines: true,
    });
    return [{ name: "CSV", matrix: out.data }];
  }
  if (ext !== "xlsx")
    throw new Error("Choose a .csv or .xlsx file. Older .xls files need saving as .xlsx first.");
  const ExcelJS = (await import("exceljs")).default;
  const book = new ExcelJS.Workbook();
  try {
    await book.xlsx.load(await file.arrayBuffer());
  } catch {
    throw new Error("This Excel file could not be read. Check that it opens and has no password.");
  }
  return book.worksheets
    .map((ws) => {
      const matrix: unknown[][] = [];
      ws.eachRow((row) => {
        const cells: unknown[] = [];
        for (let i = 1; i <= Math.min(row.cellCount, MAX_COLUMNS + 1); i++)
          cells.push(row.getCell(i).value);
        matrix.push(cells);
      });
      return { name: ws.name, matrix };
    })
    .filter((s) => s.matrix.length > 0);
}

export const columnsOf = (value: unknown): Column[] =>
  Array.isArray(value)
    ? value.filter((c): c is Column => !!c && typeof c === "object" && "name" in c && "type" in c)
    : [];
