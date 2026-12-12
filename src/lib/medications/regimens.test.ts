import { describe, expect, it } from "vitest";
import { pickRegimen, planRegimenChange, sortRegimensNewestFirst } from "./regimens";

const r = (id: string, starts_on: string, ends_on: string | null = null) => ({ id, starts_on, ends_on });

describe("pickRegimen", () => {
  const regimens = [r("old", "2026-01-01", "2026-05-31"), r("now", "2026-06-01")];

  it("includes the start day", () => {
    expect(pickRegimen(regimens, "2026-06-01")).toEqual({ state: "current", regimen: regimens[1] });
  });
  it("includes the end day", () => {
    expect(pickRegimen(regimens, "2026-05-31")).toEqual({ state: "current", regimen: regimens[0] });
  });
  it("returns the soonest upcoming regimen when none is current", () => {
    const future = [r("later", "2026-12-01"), r("soon", "2026-11-01")];
    expect(pickRegimen(future, "2026-10-15")).toEqual({ state: "upcoming", regimen: future[1] });
  });
  it("returns null when every regimen has ended", () => {
    expect(pickRegimen([r("a", "2026-01-01", "2026-02-01")], "2026-10-15")).toBeNull();
    expect(pickRegimen([], "2026-10-15")).toBeNull();
  });
  it("prefers the most recent start when regimens overlap", () => {
    const overlap = [r("a", "2026-01-01"), r("b", "2026-03-01")];
    expect(pickRegimen(overlap, "2026-04-01")?.regimen.id).toBe("b");
  });
});

describe("sortRegimensNewestFirst", () => {
  it("orders by start date descending without mutating", () => {
    const list = [r("a", "2026-01-01"), r("c", "2026-09-01"), r("b", "2026-03-01")];
    expect(sortRegimensNewestFirst(list).map((x) => x.id)).toEqual(["c", "b", "a"]);
    expect(list[0].id).toBe("a");
  });
});

describe("planRegimenChange", () => {
  it("closes the open regimen the day before the new start", () => {
    expect(planRegimenChange([r("a", "2026-01-01", "2026-03-01"), r("b", "2026-06-01")], "2026-10-15")).toEqual({
      ok: true,
      close: { id: "b", ends_on: "2026-10-14" },
    });
  });
  it("shortens a regimen that ends after the new start", () => {
    expect(planRegimenChange([r("a", "2026-06-01", "2026-12-31")], "2026-07-01")).toEqual({
      ok: true,
      close: { id: "a", ends_on: "2026-06-30" },
    });
  });
  it("closes nothing when the previous regimen already ended", () => {
    expect(planRegimenChange([r("a", "2026-01-01", "2026-02-01")], "2026-10-15")).toEqual({ ok: true, close: null });
  });
  it("allows a change when there is no regimen yet", () => {
    expect(planRegimenChange([], "2026-10-15")).toEqual({ ok: true, close: null });
  });
  it("requires the new start to be after the previous start", () => {
    expect(planRegimenChange([r("a", "2026-10-15")], "2026-10-15")).toEqual({ ok: false, error: "startNotAfterPrevious" });
    expect(planRegimenChange([r("a", "2026-10-15")], "2026-10-01")).toEqual({ ok: false, error: "startNotAfterPrevious" });
  });
  it("closes on the previous start day when the new one starts the next day", () => {
    expect(planRegimenChange([r("a", "2026-10-15")], "2026-10-16")).toEqual({
      ok: true,
      close: { id: "a", ends_on: "2026-10-15" },
    });
  });
});
