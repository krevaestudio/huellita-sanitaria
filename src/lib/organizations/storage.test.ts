import { describe, expect, it } from "vitest";
import { formatBytes, parseStorageLimit, storageLimitFields, storageUsagePercent } from "./storage";

describe("formatBytes", () => {
  it("uses binary units with one decimal at most", () => {
    expect(formatBytes(0, "en")).toBe("0 B");
    expect(formatBytes(512, "en")).toBe("512 B");
    expect(formatBytes(1024, "en")).toBe("1 KB");
    expect(formatBytes(1536, "en")).toBe("1.5 KB");
    expect(formatBytes(5 * 1024 * 1024, "en")).toBe("5 MB");
    expect(formatBytes(1073741824, "en")).toBe("1 GB");
    expect(formatBytes(1.25 * 1024 ** 3, "en")).toBe("1.3 GB");
  });
  it("uses the locale decimal separator", () => {
    expect(formatBytes(1536, "es")).toBe("1,5 KB");
  });
  it("treats negative or non-finite values as zero", () => {
    expect(formatBytes(-5, "en")).toBe("0 B");
    expect(formatBytes(Number.NaN, "en")).toBe("0 B");
  });
});

describe("storageUsagePercent", () => {
  it("rounds and clamps to 0-100", () => {
    expect(storageUsagePercent(0, 1000)).toBe(0);
    expect(storageUsagePercent(250, 1000)).toBe(25);
    expect(storageUsagePercent(5000, 1000)).toBe(100);
    expect(storageUsagePercent(10, 0)).toBe(100);
    expect(storageUsagePercent(-1, 1000)).toBe(0);
  });
});

describe("parseStorageLimit", () => {
  it("converts MB and GB to bytes", () => {
    expect(parseStorageLimit("500", "mb")).toEqual({ ok: true, bytes: 500 * 1024 ** 2 });
    expect(parseStorageLimit("2", "gb")).toEqual({ ok: true, bytes: 2 * 1024 ** 3 });
    expect(parseStorageLimit("1,5", "gb")).toEqual({ ok: true, bytes: 1.5 * 1024 ** 3 });
    expect(parseStorageLimit(" 0.5 ", "gb")).toEqual({ ok: true, bytes: 0.5 * 1024 ** 3 });
  });
  it("rejects empty, non-numeric, zero, negative and absurd values", () => {
    for (const value of ["", "  ", "abc", "0", "-1", "1e3", "1.2.3", "Infinity", "99999999"]) {
      expect(parseStorageLimit(value, "gb"), value).toEqual({ ok: false, error: "invalidStorageLimit" });
    }
  });
  it("rejects an unknown unit", () => {
    expect(parseStorageLimit("1", "kb")).toEqual({ ok: false, error: "invalidStorageLimit" });
    expect(parseStorageLimit("1", null)).toEqual({ ok: false, error: "invalidStorageLimit" });
  });
});

describe("storageLimitFields", () => {
  it("shows whole gigabytes in GB and anything else in MB", () => {
    expect(storageLimitFields(1073741824)).toEqual({ amount: "1", unit: "gb" });
    expect(storageLimitFields(5 * 1024 ** 3)).toEqual({ amount: "5", unit: "gb" });
    expect(storageLimitFields(1.5 * 1024 ** 3)).toEqual({ amount: "1536", unit: "mb" });
    expect(storageLimitFields(300 * 1024 ** 2)).toEqual({ amount: "300", unit: "mb" });
  });
});
