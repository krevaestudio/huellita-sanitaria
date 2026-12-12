import { describe, expect, it } from "vitest";
import { MAX_FILE_BYTES, validateFile } from "./validation";

const file = (name: string, type: string, size: number) => ({ name, type, size });

describe("validateFile", () => {
  it("accepts every supported type", () => {
    for (const [name, type] of [
      ["a.pdf", "application/pdf"],
      ["a.jpg", "image/jpeg"],
      ["a.png", "image/png"],
      ["a.webp", "image/webp"],
      ["a.heic", "image/heic"],
    ]) {
      expect(validateFile(file(name, type, 1000))).toEqual({ ok: true, mimeType: type });
    }
  });

  it("falls back to the extension when the browser reports no type (HEIC)", () => {
    expect(validateFile(file("photo.HEIC", "", 1000))).toEqual({ ok: true, mimeType: "image/heic" });
  });

  it("rejects unsupported types", () => {
    expect(validateFile(file("a.exe", "application/x-msdownload", 10))).toEqual({ ok: false, error: "type" });
    expect(validateFile(file("a.txt", "", 10))).toEqual({ ok: false, error: "type" });
  });

  it("rejects empty files", () => {
    expect(validateFile(file("a.pdf", "application/pdf", 0))).toEqual({ ok: false, error: "empty" });
  });

  it("enforces the 25 MB limit", () => {
    expect(MAX_FILE_BYTES).toBe(25 * 1024 * 1024);
    expect(validateFile(file("a.pdf", "application/pdf", MAX_FILE_BYTES)).ok).toBe(true);
    expect(validateFile(file("a.pdf", "application/pdf", MAX_FILE_BYTES + 1))).toEqual({ ok: false, error: "size" });
  });
});
