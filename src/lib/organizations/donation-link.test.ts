import { describe, expect, it } from "vitest";
import { describeDonationLink } from "./donation-link";

describe("describeDonationLink", () => {
  it("returns null when there is no link", () => {
    expect(describeDonationLink(null)).toBeNull();
    expect(describeDonationLink(undefined)).toBeNull();
    expect(describeDonationLink("   ")).toBeNull();
  });

  it("renders http and https URLs as links", () => {
    expect(describeDonationLink("https://mpago.la/abc")).toEqual({ kind: "link", href: "https://mpago.la/abc", label: "https://mpago.la/abc" });
    expect(describeDonationLink(" http://example.org/donar ")).toEqual({
      kind: "link",
      href: "http://example.org/donar",
      label: "http://example.org/donar",
    });
  });

  it("renders a bank alias as plain text", () => {
    expect(describeDonationLink("refugio.patitas.mp")).toEqual({ kind: "text", text: "refugio.patitas.mp" });
    expect(describeDonationLink("CBU 0000003100012345678901")).toEqual({ kind: "text", text: "CBU 0000003100012345678901" });
  });

  it("never links another scheme (stored-XSS guard)", () => {
    for (const value of [
      "javascript:alert(1)",
      "JavaScript:alert(1)",
      " javascript:alert(document.cookie)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "file:///etc/passwd",
      "ftp://example.org/x",
      "//example.org/x",
      "mailto:a@b.c",
    ]) {
      expect(describeDonationLink(value)?.kind, value).toBe("text");
    }
  });
});
