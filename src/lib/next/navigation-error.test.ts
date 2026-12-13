import { notFound, redirect } from "next/navigation";
import { describe, expect, it } from "vitest";
import { isNavigationError } from "./navigation-error";

function thrown(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error("expected a throw");
}

describe("isNavigationError", () => {
  it("recognizes the errors Next throws for redirect and notFound", () => {
    expect(isNavigationError(thrown(() => redirect("/")))).toBe(true);
    expect(isNavigationError(thrown(() => notFound()))).toBe(true);
  });

  it("leaves other errors alone", () => {
    expect(isNavigationError(new Error("boom"))).toBe(false);
    expect(isNavigationError("boom")).toBe(false);
    expect(isNavigationError(null)).toBe(false);
  });
});
