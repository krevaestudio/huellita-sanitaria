import { describe, expect, it } from "vitest";
import { isMedicationStatus } from "./status";

describe("isMedicationStatus", () => {
  it("accepts enum values only", () => {
    expect(isMedicationStatus("paused")).toBe(true);
    expect(isMedicationStatus("deleted")).toBe(false);
    expect(isMedicationStatus(null)).toBe(false);
  });
});
