import type { Tables } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import {
  allRows,
  activitiesQuery,
  datasetsQuery,
  expensesQuery,
  must,
  portfolioQuery,
} from "./data";
import { columnsOf, type Row } from "./files";
import { day, label, money, month, num, slug } from "./format";
import { achievement, averageAchievement, budgetUsed, trend } from "./metrics";
import { readSections, readStats, type ReportStats } from "./report-schema";

type Value = string | number | null | undefined;
interface Sheet {
  name: string;
  head: string[];
  rows: Value[][];
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

// Text that starts like a formula would run when a spreadsheet opens it.
const safe = (v: Value) => (typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : (v ?? ""));

async function saveCsv(sheet: Sheet, filename: string) {
  const Papa = (await import("papaparse")).default;
  const csv = Papa.unparse({
    fields: sheet.head.map((h) => String(safe(h))),
    data: sheet.rows.map((r) => r.map(safe)),
  });
  download(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }), `${filename}.csv`);
}

async function saveExcel(sheets: Sheet[], filename: string) {
  const ExcelJS = (await import("exceljs")).default;
  const book = new ExcelJS.Workbook();
  const used = new Set<string>();
  for (const s of sheets) {
    const base =
      s.name
        .replace(/[\\/*?:[\]]/g, " ")
        .replace(/^'|'$/g, "")
        .trim()
        .slice(0, 27) || "Sheet";
    let name = base;
    for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base} ${n}`;
    used.add(name.toLowerCase());
    const ws = book.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
    ws.addRow(s.head);
    for (const r of s.rows) ws.addRow(r.map((v) => v ?? null));
    const head = ws.getRow(1);
    head.font = { bold: true, color: { argb: "FFFFFFFF" } };
    head.eachCell((c) => {
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF14285A" } };
    });
    s.head.forEach((h, i) => {
      const longest = Math.max(
        h.length,
        ...s.rows.slice(0, 200).map((r) => String(r[i] ?? "").length),
      );
      const col = ws.getColumn(i + 1);
      col.width = Math.min(70, longest + 3);
      if (longest > 70) col.alignment = { wrapText: true, vertical: "top" };
    });
  }
  const buffer = await book.xlsx.writeBuffer();
  download(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `${filename}.xlsx`,
  );
}

const indicatorSheet = (items: ReportStats["indicators"]): Sheet => ({
  name: "Indicators",
  head: ["Indicator", "Unit", "Baseline", "Target", "Current value", "Achievement %"],
  rows: items.map((i) => [i.name, i.unit, i.baseline, i.target, i.value, i.achievement]),
});

const summarySheet = (p: ReportStats["project"]): Sheet => ({
  name: "Summary",
  head: ["Field", "Value"],
  rows: [
    ["Project", p.name],
    ["Code", p.code],
    ["Status", label(p.status)],
    ["Donor", p.donor],
    ["Location", p.location],
    ["Start date", p.start_date],
    ["End date", p.end_date],
    ["Currency", p.currency],
    ["Budget", p.budget],
    ["Spent", p.spent],
    ["Budget used %", budgetUsed(p)],
    ["Activity progress %", p.progress],
    ["Description", p.description],
    ["Objectives", p.objectives.join("\n")],
    ["Challenges", p.challenges],
  ],
});

async function datasetSheet(d: { id: string; name: string; columns: unknown }): Promise<Sheet> {
  const columns = columnsOf(d.columns);
  const rows = await allRows(d.id);
  return {
    name: d.name,
    head: columns.map((c) => c.name),
    rows: rows.map((r) => columns.map((c) => (r.data as Row)[c.name])),
  };
}

export async function exportDataset(d: Tables<"datasets">, format: "xlsx" | "csv") {
  const sheet = await datasetSheet(d);
  await (format === "csv" ? saveCsv(sheet, slug(d.name)) : saveExcel([sheet], slug(d.name)));
}

export async function exportProject(orgId: string, projectId: string, format: "xlsx" | "csv") {
  const load = <T>(o: { queryFn?: unknown }) => (o.queryFn as () => Promise<T>)();
  type Q<F extends (...a: never[]) => { queryFn?: unknown }> =
    NonNullable<ReturnType<F>["queryFn"]> extends (...a: never[]) => infer R ? Awaited<R> : never;
  const portfolio = await load<Q<typeof portfolioQuery>>(portfolioQuery(orgId, projectId));
  const p = portfolio.projects[0];
  if (!p) throw new Error("This project was not found.");
  const indicators = portfolio.indicators.map((i) => ({ ...i, achievement: achievement(i) }));
  if (format === "csv") return saveCsv(indicatorSheet(indicators), `${slug(p.name)}-indicators`);
  const [activities, expenses, datasets] = await Promise.all([
    load<Q<typeof activitiesQuery>>(activitiesQuery(orgId, projectId)),
    load<Q<typeof expensesQuery>>(expensesQuery(orgId, projectId)),
    load<Q<typeof datasetsQuery>>(datasetsQuery(orgId, projectId)),
  ]);
  const data: Sheet[] = [];
  for (const d of datasets) data.push(await datasetSheet(d));
  return saveExcel(
    [
      summarySheet(p),
      indicatorSheet(indicators),
      {
        name: "Readings",
        head: ["Indicator", "Date", "Value"],
        rows: indicators.flatMap((i) => i.readings.map((r) => [i.name, r.date, r.value])),
      },
      {
        name: "Activities",
        head: ["Activity", "Responsible", "Due date", "Status", "Progress %", "Notes"],
        rows: activities.map((a) => [
          a.title,
          a.responsible,
          a.due_date,
          label(a.status),
          a.progress,
          a.notes,
        ]),
      },
      {
        name: "Spending",
        head: ["Date", "Category", "Description", "Amount", "Currency"],
        rows: expenses.map((e) => [e.spent_on, e.category, e.description, e.amount, p.currency]),
      },
      ...data,
    ],
    slug(p.name),
  );
}

export async function exportReportData(report: Tables<"reports">, format: "xlsx" | "csv") {
  const stats = readStats(report.stats);
  const name = slug(report.title);
  if (format === "csv") return saveCsv(indicatorSheet(stats.indicators), `${name}-indicators`);
  return saveExcel(
    [
      {
        name: "Report",
        head: ["Section", "Text"],
        rows: [
          ...(report.is_demo ? [["Note", "Demo content: template text, not written by AI."]] : []),
          ...readSections(report.sections).map((s) => [s.title, s.body]),
        ],
      },
      summarySheet(stats.project),
      indicatorSheet(stats.indicators),
      {
        name: "Activities",
        head: ["Activity", "Responsible", "Due date", "Status", "Progress %"],
        rows: stats.activities.map((a) => [
          a.title,
          a.responsible,
          a.due_date,
          label(a.status),
          a.progress,
        ]),
      },
      {
        name: "Spending by month",
        head: ["Month", "Amount", "Currency"],
        rows: stats.spend_by_month.map((m) => [m.month, m.amount, m.currency]),
      },
    ],
    name,
  );
}

export interface Branding {
  color: string;
  logoPath: string | null;
  footer: string | null;
}

export async function fileUrl(path: string, downloadAs?: string) {
  const res = await supabase.storage
    .from("project-files")
    .createSignedUrl(path, 3600, downloadAs ? { download: downloadAs } : {});
  return must(res).signedUrl;
}

const latin = (s: string) =>
  s
    .replace(/[\u2018\u2019\u201B]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u2022\u00B7]/g, "-")
    .replace(/\u2264/g, "<=")
    .replace(/\u2265/g, ">=")
    .replace(/[\u00A0\u2009\u202F\u2007]/g, " ")
    .replace(/[\u200B-\u200F\uFEFF]/g, "");

const rgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/** Returns false when the text uses a script the built-in PDF fonts cannot draw. */
export async function exportPdf(report: Tables<"reports">, brand: Branding): Promise<boolean> {
  const stats = readStats(report.stats);
  const sections = readSections(report.sections);
  // eslint-disable-next-line no-control-regex
  if (/[^\u0000-\u00FF]/.test(latin(JSON.stringify([report.title, sections, stats, brand.footer]))))
    return false;

  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const [L, W, BOTTOM] = [18, 174, 276];
  const main = rgb(brand.color);
  const ink: [number, number, number] = [32, 40, 66];
  const grey: [number, number, number] = [96, 106, 130];
  const palette: [number, number, number][] = [
    main,
    [56, 125, 201],
    [43, 145, 148],
    [143, 190, 226],
    [205, 150, 52],
    [120, 128, 150],
  ];
  let y = 20;
  const room = (h: number) => {
    if (y + h > BOTTOM) {
      doc.addPage();
      y = 20;
    }
  };
  const write = (s: string, size: number, color = ink, bold = false, x = L, width = W) => {
    doc
      .setFont("helvetica", bold ? "bold" : "normal")
      .setFontSize(size)
      .setTextColor(...color);
    const step = size * 0.5;
    for (const line of doc.splitTextToSize(latin(s), width) as string[]) {
      room(step);
      // Page breaks reset nothing, but tables may have changed the style in between.
      doc.text(line, x, y);
      y += step;
    }
  };
  const tableEnd = () => {
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  };
  const table = (head: string[], body: string[][]) => {
    room(24);
    autoTable(doc, {
      startY: y,
      margin: { left: L, right: L, top: 20, bottom: 22 },
      head: [head.map(latin)],
      body: body.map((r) => r.map(latin)),
      theme: "plain",
      styles: {
        fontSize: 8.5,
        cellPadding: 2,
        textColor: ink,
        lineColor: [215, 221, 233],
        lineWidth: { bottom: 0.2 },
      },
      headStyles: {
        textColor: main,
        fontStyle: "bold",
        lineWidth: { bottom: 0.5 },
        lineColor: main,
      },
      rowPageBreak: "avoid",
    });
    tableEnd();
  };
  const caption = (s: string) => {
    write(s, 9, grey, true);
    y += 2;
  };

  if (brand.logoPath) {
    try {
      const blob = await (await fetch(await fileUrl(brand.logoPath))).blob();
      const data = await new Promise<string>((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result));
        r.onerror = () => rej(new Error("Logo could not be read"));
        r.readAsDataURL(blob);
      });
      const size = doc.getImageProperties(data);
      const h = Math.min(16, (50 * size.height) / size.width);
      doc.addImage(data, L, y - 6, (h * size.width) / size.height, h);
      y += h;
    } catch (e) {
      console.error("Logo left out of the PDF", e);
    }
  }
  const p = stats.project;
  write(`${stats.organization}  |  ${label(report.report_type)}`, 10, main, true);
  y += 5;
  write(report.title, 20, ink, true);
  y += 1;
  if (report.is_demo)
    write(
      "Demo content: template text filled with project data, not written by AI.",
      9,
      [150, 90, 20],
      true,
    );
  if (p.is_sample) write("Based on a sample project with example data.", 9, [150, 90, 20], true);
  y += 3;
  table(
    ["Donor", "Location", "Project period", "Report date"],
    [
      [
        p.donor || "Not recorded",
        p.location || "Not recorded",
        `${day(p.start_date)} to ${day(p.end_date)}`,
        day(stats.generated_at),
      ],
    ],
  );
  const score = averageAchievement(stats.indicators);
  const tiles: [string, string][] = [
    [`${p.progress}%`, "Activity progress"],
    [score === null ? "No data" : `${score}%`, "Indicator achievement"],
    [`${budgetUsed(p)}%`, `Budget used of ${money(p.budget, p.currency)}`],
    [`${p.activities_done} of ${p.activities_total}`, "Activities complete"],
  ];
  room(20);
  const tileY = y;
  tiles.forEach(([v, t], i) => {
    const x = L + (i * W) / 4;
    doc
      .setDrawColor(...main)
      .setLineWidth(0.6)
      .line(x, tileY - 3, x + W / 4 - 4, tileY - 3);
    doc
      .setFont("helvetica", "bold")
      .setFontSize(15)
      .setTextColor(...main)
      .text(latin(v), x, tileY + 4);
    doc
      .setFont("helvetica", "normal")
      .setFontSize(7.5)
      .setTextColor(...grey);
    doc.text(doc.splitTextToSize(latin(t), W / 4 - 4) as string[], x, tileY + 9);
  });
  y += 22;

  const bars = () => {
    const items = stats.indicators.filter((i) => i.achievement !== null).slice(0, 10);
    if (!items.length) return;
    room(12 + items.length * 9);
    caption("Indicator achievement, % of target");
    for (const i of items) {
      const v = i.achievement ?? 0;
      doc
        .setFont("helvetica", "normal")
        .setFontSize(8.5)
        .setTextColor(...ink);
      doc.text((doc.splitTextToSize(latin(i.name), 62) as string[])[0] ?? "", L, y + 3.6);
      doc.setFillColor(232, 236, 245).rect(L + 66, y, 92, 5, "F");
      doc
        .setFillColor(...main)
        .rect(L + 66, y, Math.max(0.4, (92 * Math.min(100, v)) / 100), 5, "F");
      doc.text(`${v}%`, L + 161, y + 3.8);
      y += 8;
    }
    y += 5;
  };
  const line = (
    title: string,
    points: { label: string; value: number }[],
    fmt: (n: number) => string,
  ) => {
    if (points.length < 2) return;
    room(58);
    caption(title);
    const [x0, y0, w, h] = [L + 20, y, W - 24, 38];
    const top = Math.max(...points.map((q) => q.value), 1);
    doc
      .setFontSize(7.5)
      .setFont("helvetica", "normal")
      .setTextColor(...grey)
      .setLineWidth(0.2);
    for (let g = 0; g <= 2; g++) {
      const gy = y0 + h - (h * g) / 2;
      doc.setDrawColor(215, 221, 233).line(x0, gy, x0 + w, gy);
      doc.text(latin(fmt((top * g) / 2)), x0 - 2, gy + 1, { align: "right" });
    }
    const at = (i: number, v: number): [number, number] => [
      x0 + (w * i) / (points.length - 1),
      y0 + h - (h * v) / top,
    ];
    doc.setDrawColor(...main).setLineWidth(0.7);
    points.forEach((q, i) => {
      const [x, yy] = at(i, q.value);
      const prev = points[i - 1];
      if (prev) doc.line(...at(i - 1, prev.value), x, yy);
      doc.setFillColor(...main).circle(x, yy, 0.8, "F");
      if (i % Math.ceil(points.length / 9) === 0)
        doc.text(latin(q.label), x, y0 + h + 5, { align: "center" });
    });
    y += h + 13;
  };
  const pie = () => {
    const all = stats.spend_by_category;
    const total = all.reduce((a, c) => a + c.amount, 0);
    if (!total) return;
    const items =
      all.length > 6
        ? [
            ...all.slice(0, 5),
            { label: "Other", amount: all.slice(5).reduce((a, c) => a + c.amount, 0) },
          ]
        : all;
    room(52);
    caption("Spending by category");
    const [cx, cy, r] = [L + 22, y + 20, 19];
    let a = -Math.PI / 2;
    items.forEach((c, i) => {
      const end = a + (c.amount / total) * 2 * Math.PI;
      const steps = Math.max(2, Math.ceil((end - a) / 0.05));
      const pts = Array.from({ length: steps + 1 }, (_, k): [number, number] => {
        const t = a + ((end - a) * k) / steps;
        return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
      });
      const path = [...pts, [cx, cy] as [number, number]];
      const moves = path.map((q, k): [number, number] => {
        const b = k === 0 ? [cx, cy] : path[k - 1]!;
        return [q[0] - b[0]!, q[1] - b[1]!];
      });
      doc
        .setFillColor(...palette[i % palette.length]!)
        .setDrawColor(255, 255, 255)
        .setLineWidth(0.4)
        .lines(moves, cx, cy, [1, 1], "FD", true);
      const ly = y + 6 + i * 6.5;
      doc.rect(L + 54, ly - 3, 3.5, 3.5, "F");
      doc
        .setFont("helvetica", "normal")
        .setFontSize(9)
        .setTextColor(...ink);
      doc.text(
        latin(
          `${c.label}: ${money(c.amount, p.currency)} (${Math.round((c.amount / total) * 100)}%)`,
        ),
        L + 60,
        ly,
      );
      a = end;
    });
    y += 48;
  };

  for (const s of sections) {
    room(24);
    y += 2;
    write(s.title, 13, main, true);
    y += 1.5;
    for (const part of s.body.split(/\n+/).filter((t) => t.trim())) {
      const bullet = /^\s*[-*]\s+/.test(part);
      if (bullet) {
        room(5);
        doc.setFillColor(...main).circle(L + 1.5, y - 1.2, 0.6, "F");
        write(part.replace(/^\s*[-*]\s+/, ""), 10, ink, false, L + 5, W - 5);
        y += 1;
      } else {
        write(part, 10);
        y += 2.5;
      }
    }
    y += 3;
    if (s.key === "activities" && stats.activities.length)
      table(
        ["Activity", "Status", "Progress", "Due"],
        stats.activities.map((a) => [a.title, label(a.status), `${a.progress}%`, day(a.due_date)]),
      );
    if (s.key === "results" && stats.indicators.length) {
      table(
        ["Indicator", "Baseline", "Target", "Current", "Achieved"],
        stats.indicators.map((i) => [
          `${i.name}${i.unit ? ` (${i.unit})` : ""}`,
          num(i.baseline),
          num(i.target),
          num(i.value),
          i.achievement === null ? "No data" : `${i.achievement}%`,
        ]),
      );
      bars();
    }
    if (s.key === "analysis") {
      line(
        "Spending by month",
        stats.spend_by_month.map((m) => ({ label: month(m.month), value: m.amount })),
        (n) => money(n, p.currency, true),
      );
      pie();
      const best = [...stats.indicators].sort((a, b) => b.readings.length - a.readings.length)[0];
      if (best)
        line(
          `Trend: ${best.name}`,
          trend(best).map((r) => ({ label: day(r.date).replace(/ \d{4}$/, ""), value: r.value })),
          (n) => num(n, 0),
        );
      for (const d of stats.datasets) {
        const cols = d.columns.filter((c) => c.type === "number" && !Array.isArray(c.summary));
        if (!cols.length) continue;
        room(30);
        caption(`${d.dataset}: ${num(d.rows)} records`);
        table(
          ["Field", "Mean", "Median", "Min", "Max", "Std. dev."],
          cols.map((c) => {
            const v = c.summary as Record<string, number | null>;
            return [
              c.name,
              ...["mean", "median", "min", "max", "std_dev"].map((k) => num(v[k], 2)),
            ];
          }),
        );
      }
    }
  }
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc
      .setFont("helvetica", "normal")
      .setFontSize(8)
      .setTextColor(...grey);
    doc.text(
      latin(`${report.is_demo ? "Demo content. " : ""}${brand.footer || stats.organization}`),
      L,
      288,
    );
    doc.text(`Page ${i} of ${pages}`, L + W, 288, { align: "right" });
  }
  download(doc.output("blob"), `${slug(report.title)}.pdf`);
  return true;
}
