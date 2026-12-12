import { describe, expect, it } from "vitest";
import { LICENSE_URL, ORIGINAL_REPO_URL, resolveSourceUrl } from "./project";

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
