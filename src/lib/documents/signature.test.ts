import { describe, expect, it } from "vitest";
import { matchesSignature, SIGNATURE_BYTES, sniffMimeType } from "./signature";

const bytes = (...values: (number | string)[]) =>
  new Uint8Array(values.flatMap((v) => (typeof v === "string" ? [...v].map((c) => c.charCodeAt(0)) : [v])));

const pdf = bytes("%PDF-1.7\n");
const png = bytes(0x89, "PNG", 0x0d, 0x0a, 0x1a, 0x0a, 0, 0);
const jpeg = bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0x10);
const webp = bytes("RIFF", 0x24, 0, 0, 0, "WEBPVP8 ");
const heic = bytes(0, 0, 0, 0x18, "ftypheic", 0, 0, 0, 0);
const heifMif1 = bytes(0, 0, 0, 0x18, "ftypmif1", 0, 0, 0, 0);
const html = bytes("<!doctype html><script>");

describe("sniffMimeType", () => {
  it.each([
    [pdf, "application/pdf"],
    [png, "image/png"],
    [jpeg, "image/jpeg"],
    [webp, "image/webp"],
    [heic, "image/heic"],
    [heifMif1, "image/heif"],
  ])("detects %#", (input, type) => {
    expect(sniffMimeType(input)).toBe(type);
  });

  it("returns null for anything else, including short input", () => {
    expect(sniffMimeType(html)).toBeNull();
    expect(sniffMimeType(bytes("%PD"))).toBeNull();
    expect(sniffMimeType(new Uint8Array())).toBeNull();
    expect(sniffMimeType(bytes("RIFF", 0, 0, 0, 0, "WAVE"))).toBeNull();
    expect(sniffMimeType(bytes(0, 0, 0, 0x18, "ftypisom"))).toBeNull();
  });
});

describe("matchesSignature", () => {
  it("accepts content that matches the declared type", () => {
    expect(matchesSignature(pdf, "application/pdf")).toBe(true);
    expect(matchesSignature(jpeg, "image/jpeg")).toBe(true);
  });
  it("treats image/heic and image/heif as one family", () => {
    expect(matchesSignature(heic, "image/heif")).toBe(true);
    expect(matchesSignature(heifMif1, "image/heic")).toBe(true);
  });
  it("rejects mismatches and unknown declared types", () => {
    expect(matchesSignature(html, "application/pdf")).toBe(false);
    expect(matchesSignature(png, "image/jpeg")).toBe(false);
    expect(matchesSignature(pdf, "text/html")).toBe(false);
  });
  it("needs only a short prefix", () => {
    expect(SIGNATURE_BYTES).toBeLessThanOrEqual(32);
  });
});
