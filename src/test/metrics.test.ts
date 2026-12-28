import { describe, expect, it } from "vitest";
import { achievement, averageAchievement, budgetUsed, projectHealth, trend } from "@/lib/metrics";
import { toTable } from "@/lib/files";

describe("indicator performance", () => {
  it("measures progress from baseline to target", () => {
    expect(achievement({ value: 7920, baseline: 0, target: 12000 })).toBe(66);
  });
  it("works when the goal is to bring a number down", () => {
    expect(achievement({ value: 24, baseline: 48, target: 12 })).toBe(67);
  });
  it("gives no score without data", () => {
    expect(achievement({ value: null, baseline: 0, target: 10 })).toBeNull();
  });
  it("does not let one overshoot hide a miss", () => {
    const items = [
      { value: 300, baseline: 0, target: 100 },
      { value: 0, baseline: 0, target: 100 },
    ];
    expect(averageAchievement(items)).toBe(50);
  });
  it("adds up cumulative readings", () => {
    const readings = [
      { date: "2026-01-01", value: 2 },
      { date: "2026-02-01", value: 3 },
    ];
    expect(trend({ aggregation: "sum", readings }).map((r) => r.value)).toEqual([2, 5]);
    expect(trend({ aggregation: "latest", readings }).map((r) => r.value)).toEqual([2, 3]);
  });
});

describe("project tracking", () => {
  const base = {
    status: "active",
    start_date: "2026-01-01",
    end_date: "2026-12-31",
    budget: 1000,
    spent: 400,
    progress: 50,
  };
  const mid = new Date("2026-07-02");
  it("compares progress with time and budget", () => {
    expect(budgetUsed(base)).toBe(40);
    expect(projectHealth(base, mid)).toBe("on_track");
    expect(projectHealth({ ...base, progress: 35 }, mid)).toBe("watch");
    expect(projectHealth({ ...base, progress: 10 }, mid)).toBe("at_risk");
    expect(projectHealth({ ...base, spent: 1200 }, mid)).toBe("at_risk");
  });
});

describe("uploaded files", () => {
  it("reads headers, numbers and dates, and keeps codes as text", () => {
    const t = toTable([
      ["Code", "People", "Date", "People"],
      ["007", "1,250", "2026-03-01", 4],
      ["", "", "", ""],
      ["008", 30, "2026-03-02", 5],
    ]);
    expect(t.columns).toEqual([
      { name: "Code", type: "text" },
      { name: "People", type: "number" },
      { name: "Date", type: "date" },
      { name: "People 2", type: "number" },
    ]);
    expect(t.rows).toHaveLength(2);
    expect(t.rows[0]).toEqual({ Code: "007", People: 1250, Date: "2026-03-01", "People 2": 4 });
  });
});
