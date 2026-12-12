import { describe, expect, it } from "vitest";
import { latestPerPanel, latestSampleRows } from "./latest";

type Row = { id: string; panel: string | null; sampled_on: string };
const row = (id: string, panel: string | null, sampled_on: string): Row => ({ id, panel, sampled_on });

describe("latestPerPanel", () => {
  it("keeps only the most recent sample date of each panel", () => {
    const groups = latestPerPanel([
      row("a", "hemogram", "2026-01-10"),
      row("b", "hemogram", "2026-03-02"),
      row("c", "biochemistry", "2025-12-01"),
      row("d", "hemogram", "2026-03-02"),
    ]);
    expect(groups).toEqual([
      { panel: "hemogram", sampled_on: "2026-03-02", rows: [row("b", "hemogram", "2026-03-02"), row("d", "hemogram", "2026-03-02")] },
      { panel: "biochemistry", sampled_on: "2025-12-01", rows: [row("c", "biochemistry", "2025-12-01")] },
    ]);
  });

  it("orders panels sharing a date by name and groups rows without panel", () => {
    const groups = latestPerPanel([row("a", "urinalysis", "2026-02-01"), row("b", null, "2026-02-01"), row("c", "endocrine", "2026-02-01")]);
    expect(groups.map((group) => group.panel)).toEqual([null, "endocrine", "urinalysis"]);
  });

  it("returns an empty list without rows", () => {
    expect(latestPerPanel([])).toEqual([]);
  });
});

describe("latestSampleRows", () => {
  it("returns every row from the latest sample date", () => {
    const rows = [row("a", "hemogram", "2026-01-10"), row("b", "urinalysis", "2026-03-02"), row("c", "hemogram", "2026-03-02")];
    expect(latestSampleRows(rows)).toEqual({ sampled_on: "2026-03-02", rows: [rows[1], rows[2]] });
  });
  it("returns null without rows", () => {
    expect(latestSampleRows([])).toBeNull();
  });
});
