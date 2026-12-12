import { describe, expect, it } from "vitest";
import { safeNextPath } from "./next-path";

describe("safeNextPath", () => {
  it("keeps same-origin relative paths", () => {
    expect(safeNextPath("/invite/abc123")).toBe("/invite/abc123");
    expect(safeNextPath("/documents?kind=lab#top")).toBe("/documents?kind=lab#top");
    expect(safeNextPath("/")).toBe("/");
    // Percent-encoded characters stay encoded in the path: harmless.
    expect(safeNextPath("/%0a")).toBe("/%0a");
  });
  it("rejects dot segments that normalize to a protocol-relative path", () => {
    expect(safeNextPath("/..//evil.com")).toBe("/");
    expect(safeNextPath("/.//evil.com")).toBe("/");
    expect(safeNextPath("/a/../..//evil.com")).toBe("/");
  });
  it("normalizes harmless dot segments", () => {
    expect(safeNextPath("/a/../invite/abc")).toBe("/invite/abc");
  });
  it("falls back to / for missing or non-string values", () => {
    expect(safeNextPath(null)).toBe("/");
    expect(safeNextPath(undefined)).toBe("/");
    expect(safeNextPath("")).toBe("/");
    expect(safeNextPath(new File([], "x"))).toBe("/");
  });
  it("rejects absolute and protocol-relative URLs", () => {
    for (const value of [
      "https://evil.example",
      "//evil.example",
      "///evil.example",
      "/\\evil.example",
      "\\\\evil.example",
      "javascript:alert(1)",
      "invite/abc",
      " /invite/abc",
      "/\t/evil.example",
    ]) {
      expect(safeNextPath(value), value).toBe("/");
    }
  });
  it("rejects control characters", () => {
    expect(safeNextPath("/ok\nLocation: https://evil.example")).toBe("/");
  });
});
