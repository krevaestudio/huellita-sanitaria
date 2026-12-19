import { describe, expect, it } from "vitest";
import {
  LICENSE_URL,
  ORIGINAL_REPO_URL,
  donationsEnabled,
  resolveDonateCvu,
  resolveDonateHolder,
  resolveDonateUrl,
  resolveSourceUrl,
} from "./project";

describe("project links", () => {
  it("points the license link at the LICENSE file of the original repository", () => {
    expect(ORIGINAL_REPO_URL).toBe("https://github.com/krevaestudio/huellita-sanitaria");
    expect(LICENSE_URL).toBe("https://github.com/krevaestudio/huellita-sanitaria/blob/main/LICENSE");
  });
});

describe("resolveSourceUrl", () => {
  it("falls back to the original repository when unset", () => {
    expect(resolveSourceUrl(undefined)).toBe(ORIGINAL_REPO_URL);
  });

  it("falls back to the original repository when empty or blank", () => {
    expect(resolveSourceUrl("")).toBe(ORIGINAL_REPO_URL);
    expect(resolveSourceUrl("   ")).toBe(ORIGINAL_REPO_URL);
  });

  it("uses a valid https URL", () => {
    expect(resolveSourceUrl("https://git.example.org/me/my-fork")).toBe("https://git.example.org/me/my-fork");
  });

  it("uses a valid http URL and trims surrounding whitespace", () => {
    expect(resolveSourceUrl("  http://example.com/fork  ")).toBe("http://example.com/fork");
  });

  it("falls back for non-http schemes", () => {
    expect(resolveSourceUrl("javascript:alert(1)")).toBe(ORIGINAL_REPO_URL);
    expect(resolveSourceUrl("ftp://example.com/fork")).toBe(ORIGINAL_REPO_URL);
    expect(resolveSourceUrl("data:text/html,hi")).toBe(ORIGINAL_REPO_URL);
  });

  it("falls back for values that are not URLs", () => {
    expect(resolveSourceUrl("not a url")).toBe(ORIGINAL_REPO_URL);
    expect(resolveSourceUrl("github.com/me/fork")).toBe(ORIGINAL_REPO_URL);
  });
});

describe("resolveDonateUrl", () => {
  it("returns null when unset, empty or blank, so no donate link is shown", () => {
    expect(resolveDonateUrl(undefined)).toBeNull();
    expect(resolveDonateUrl("")).toBeNull();
    expect(resolveDonateUrl("   ")).toBeNull();
  });

  it("uses a valid http(s) URL and trims surrounding whitespace", () => {
    expect(resolveDonateUrl("https://cafecito.app/huellita")).toBe("https://cafecito.app/huellita");
    expect(resolveDonateUrl("  http://example.com/donate  ")).toBe("http://example.com/donate");
  });

  it("returns null for non-http schemes and values that are not URLs", () => {
    expect(resolveDonateUrl("javascript:alert(1)")).toBeNull();
    expect(resolveDonateUrl("data:text/html,hi")).toBeNull();
    expect(resolveDonateUrl("cafecito.app/huellita")).toBeNull();
  });
});

describe("resolveDonateCvu", () => {
  it("returns the 22 digits, with or without spaces", () => {
    expect(resolveDonateCvu("0000000000000000000000")).toBe("0000000000000000000000");
    expect(resolveDonateCvu(" 00000000 00000000 000000 ")).toBe("0000000000000000000000");
  });

  it("returns null for 21 or 23 digits, letters, empty or unset", () => {
    expect(resolveDonateCvu("000000000000000000000")).toBeNull();
    expect(resolveDonateCvu("00000000000000000000000")).toBeNull();
    expect(resolveDonateCvu("000000000000000000000a")).toBeNull();
    expect(resolveDonateCvu("")).toBeNull();
    expect(resolveDonateCvu("   ")).toBeNull();
    expect(resolveDonateCvu(undefined)).toBeNull();
  });
});

describe("resolveDonateHolder", () => {
  it("trims the holder name", () => {
    expect(resolveDonateHolder("  Nombre de prueba ")).toBe("Nombre de prueba");
  });

  it("returns null when empty, blank or unset", () => {
    expect(resolveDonateHolder("")).toBeNull();
    expect(resolveDonateHolder("   ")).toBeNull();
    expect(resolveDonateHolder(undefined)).toBeNull();
  });
});

describe("donationsEnabled", () => {
  const cvu = "0000000000000000000000";
  const url = "https://cafecito.app/huellita";

  it("is on with only a CVU, only a URL, or both", () => {
    expect(donationsEnabled(cvu, undefined)).toBe(true);
    expect(donationsEnabled(undefined, url)).toBe(true);
    expect(donationsEnabled(cvu, url)).toBe(true);
  });

  it("is off with neither, or with invalid values", () => {
    expect(donationsEnabled(undefined, undefined)).toBe(false);
    expect(donationsEnabled("123", "javascript:alert(1)")).toBe(false);
    expect(donationsEnabled("", "")).toBe(false);
  });
});
