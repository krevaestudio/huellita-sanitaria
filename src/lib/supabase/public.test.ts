import { afterEach, describe, expect, it, vi } from "vitest";
import { createPublicClient } from "./public";

afterEach(() => vi.unstubAllEnvs());

describe("createPublicClient", () => {
  it("builds a cookie-less client from the public Supabase variables", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "dummy");
    expect(typeof createPublicClient().from).toBe("function");
  });

  it("fails clearly when the Supabase variables are missing", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    expect(() => createPublicClient()).toThrow(/Missing Supabase environment variable/);
  });
});
