import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { LEGACY_REDIRECTS } from "./legacy-redirects";

/** Every URL `src/app` serves, as a redirect pattern: no route groups, `[id]` written `:id`. */
function servedPaths(): string[] {
  const appDir = fileURLToPath(new URL("../../app", import.meta.url));
  return readdirSync(appDir, { recursive: true, encoding: "utf8" })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => /(^|\/)(page\.tsx|route\.ts)$/.test(file))
    .map((file) => {
      const segments = file.split("/").slice(0, -1).filter((segment) => !segment.startsWith("("));
      return `/${segments.map((segment) => segment.replace(/^\[(.+)\]$/, ":$1")).join("/")}`;
    });
}

describe("LEGACY_REDIRECTS", () => {
  it("sends every old URL to a page that exists", () => {
    const served = servedPaths();
    expect(LEGACY_REDIRECTS.filter(({ destination }) => !served.includes(destination))).toEqual([]);
  });

  it("leaves no page at an old URL, where the redirect would hide it", () => {
    const sources = LEGACY_REDIRECTS.map(({ source }) => source);
    expect(servedPaths().filter((path) => sources.includes(path))).toEqual([]);
  });

  it("covers every page but the home page", () => {
    const destinations = LEGACY_REDIRECTS.map(({ destination }) => destination);
    expect([...destinations].sort()).toEqual(servedPaths().filter((path) => path !== "/").sort());
  });
});
