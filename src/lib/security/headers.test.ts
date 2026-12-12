import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy, buildSecurityHeaders, supabaseOrigins } from "./headers";

function directives(csp: string): Map<string, string[]> {
  return new Map(
    csp
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const [name, ...values] = part.split(/\s+/);
        return [name, values];
      }),
  );
}

function headerMap(headers: { key: string; value: string }[]): Map<string, string> {
  return new Map(headers.map((h) => [h.key, h.value]));
}

describe("supabaseOrigins", () => {
  it("derives the https and wss origins from a cloud URL", () => {
    expect(supabaseOrigins("https://abc.supabase.co/")).toEqual({
      http: "https://abc.supabase.co",
      ws: "wss://abc.supabase.co",
    });
  });

  it("derives http and ws origins for the local stack", () => {
    expect(supabaseOrigins("http://127.0.0.1:54321")).toEqual({
      http: "http://127.0.0.1:54321",
      ws: "ws://127.0.0.1:54321",
    });
  });

  it("ignores missing, invalid or non-http URLs", () => {
    expect(supabaseOrigins(undefined)).toBeNull();
    expect(supabaseOrigins("not a url")).toBeNull();
    expect(supabaseOrigins("javascript:alert(1)")).toBeNull();
  });
});

describe("buildContentSecurityPolicy", () => {
  const prod = { supabaseUrl: "https://abc.supabase.co", env: "production" as const };

  it("locks down the defaults", () => {
    const d = directives(buildContentSecurityPolicy(prod));
    expect(d.get("default-src")).toEqual(["'self'"]);
    expect(d.get("frame-ancestors")).toEqual(["'none'"]);
    expect(d.get("object-src")).toEqual(["'none'"]);
    expect(d.get("base-uri")).toEqual(["'self'"]);
    expect(d.get("form-action")).toEqual(["'self'"]);
  });

  it("allows the Supabase origin only where the app needs it", () => {
    const d = directives(buildContentSecurityPolicy(prod));
    expect(d.get("img-src")).toEqual(["'self'", "data:", "blob:", "https://abc.supabase.co"]);
    expect(d.get("connect-src")).toEqual(["'self'", "https://abc.supabase.co", "wss://abc.supabase.co"]);
    expect(d.get("frame-src")).toEqual(["https://abc.supabase.co"]);
    expect(d.get("script-src")).not.toContain("https://abc.supabase.co");
  });

  it("keeps static and partial prerendering working without nonces", () => {
    const d = directives(buildContentSecurityPolicy(prod));
    expect(d.get("script-src")).toEqual(["'self'", "'unsafe-inline'"]);
    expect(d.get("style-src")).toEqual(["'self'", "'unsafe-inline'"]);
  });

  it("adds 'unsafe-eval' only in development", () => {
    const dev = directives(buildContentSecurityPolicy({ ...prod, env: "development" }));
    expect(dev.get("script-src")).toContain("'unsafe-eval'");
    expect(directives(buildContentSecurityPolicy(prod)).get("script-src")).not.toContain("'unsafe-eval'");
    expect(directives(buildContentSecurityPolicy({ ...prod, env: "test" })).get("script-src")).not.toContain(
      "'unsafe-eval'",
    );
  });

  it("upgrades insecure requests only in production with an https backend", () => {
    expect(directives(buildContentSecurityPolicy(prod)).has("upgrade-insecure-requests")).toBe(true);
    const local = buildContentSecurityPolicy({ supabaseUrl: "http://127.0.0.1:54321", env: "production" });
    expect(directives(local).has("upgrade-insecure-requests")).toBe(false);
    const dev = buildContentSecurityPolicy({ ...prod, env: "development" });
    expect(directives(dev).has("upgrade-insecure-requests")).toBe(false);
  });

  it("blocks frames entirely when the Supabase URL is unknown", () => {
    const d = directives(buildContentSecurityPolicy({ supabaseUrl: undefined, env: "production" }));
    expect(d.get("frame-src")).toEqual(["'none'"]);
    expect(d.get("connect-src")).toEqual(["'self'"]);
  });
});

describe("buildSecurityHeaders", () => {
  it("sets the hardening headers on every environment", () => {
    const h = headerMap(buildSecurityHeaders({ supabaseUrl: "https://abc.supabase.co", env: "development" }));
    expect(h.get("Content-Security-Policy")).toContain("default-src 'self'");
    expect(h.get("X-Content-Type-Options")).toBe("nosniff");
    expect(h.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(h.get("X-Frame-Options")).toBe("DENY");
    expect(h.get("Permissions-Policy")).toBe("camera=(), microphone=(), geolocation=(), interest-cohort=()");
  });

  it("sends HSTS only in production", () => {
    const prod = headerMap(buildSecurityHeaders({ supabaseUrl: "https://abc.supabase.co", env: "production" }));
    expect(prod.get("Strict-Transport-Security")).toBe("max-age=63072000; includeSubDomains");
    const dev = headerMap(buildSecurityHeaders({ supabaseUrl: "https://abc.supabase.co", env: "development" }));
    expect(dev.has("Strict-Transport-Security")).toBe(false);
  });
});
