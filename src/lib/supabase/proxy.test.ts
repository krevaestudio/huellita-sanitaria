import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getClaims = vi.fn();
let cookieOptions: { cookies: { setAll: (c: { name: string; value: string; options: object }[], h: Record<string, string>) => void } };

vi.mock("@supabase/ssr", () => ({
  createServerClient: (_url: string, _key: string, options: typeof cookieOptions) => {
    cookieOptions = options;
    return { auth: { getClaims } };
  },
}));

import { updateSession } from "./proxy";

const ORIGIN = "http://localhost:3000";

function request(path: string) {
  return new NextRequest(new URL(path, ORIGIN));
}

function signedIn(isIn: boolean) {
  getClaims.mockResolvedValue({ data: isIn ? { claims: { sub: "user" } } : null });
}

function locationOf(response: Response) {
  const location = response.headers.get("location");
  return location ? new URL(location) : null;
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "dummy");
});

afterEach(() => {
  vi.unstubAllEnvs();
  getClaims.mockReset();
});

describe("updateSession: landing at `/`", () => {
  it("rewrites a visitor without a session to the landing, keeping the address", async () => {
    vi.stubEnv("NEXT_PUBLIC_SHOW_LANDING", "true");
    signedIn(false);
    const response = await updateSession(request("/"));
    expect(response.headers.get("x-middleware-rewrite")).toBe(`${ORIGIN}/inicio`);
    expect(response.headers.get("location")).toBeNull();
  });

  it.each([undefined, "", "false", "1", "TRUE"])("redirects to login when the flag is %j", async (flag) => {
    if (flag !== undefined) vi.stubEnv("NEXT_PUBLIC_SHOW_LANDING", flag);
    signedIn(false);
    const response = await updateSession(request("/"));
    expect(locationOf(response)?.pathname).toBe("/iniciar-sesion");
  });

  it("lets a signed-in user through to the dashboard", async () => {
    vi.stubEnv("NEXT_PUBLIC_SHOW_LANDING", "true");
    signedIn(true);
    const response = await updateSession(request("/"));
    expect(response.headers.get("x-middleware-rewrite")).toBeNull();
    expect(response.headers.get("location")).toBeNull();
  });

  it("still redirects any other private path without a session", async () => {
    vi.stubEnv("NEXT_PUBLIC_SHOW_LANDING", "true");
    signedIn(false);
    for (const path of ["/mascotas", "/documentos", "/inicio", "/medicacion/nueva"]) {
      const response = await updateSession(request(path));
      expect(locationOf(response)?.pathname, path).toBe("/iniciar-sesion");
      expect(response.headers.get("x-middleware-rewrite"), path).toBeNull();
    }
  });
});

describe("updateSession: existing guard", () => {
  it("redirects a visitor without a session on a private path", async () => {
    signedIn(false);
    const response = await updateSession(request("/mascotas"));
    expect(locationOf(response)?.pathname).toBe("/iniciar-sesion");
  });

  it("keeps public paths reachable without a session", async () => {
    signedIn(false);
    for (const path of ["/iniciar-sesion", "/crear-cuenta", "/acerca-de", "/refugios/algo"]) {
      const response = await updateSession(request(path));
      expect(response.headers.get("location"), path).toBeNull();
    }
  });

  it("sends a signed-in user on the auth pages to the `next` path", async () => {
    signedIn(true);
    for (const path of ["/iniciar-sesion", "/crear-cuenta"]) {
      const response = await updateSession(request(`${path}?next=/invitacion/abc`));
      expect(locationOf(response)?.pathname, path).toBe("/invitacion/abc");
    }
  });
});

describe("updateSession: regression pins", () => {
  it("keeps refreshed cookies and cache-control on the landing rewrite", async () => {
    vi.stubEnv("NEXT_PUBLIC_SHOW_LANDING", "true");
    getClaims.mockImplementation(async () => {
      cookieOptions.cookies.setAll([{ name: "sb", value: "1", options: {} }], { "cache-control": "private, no-store" });
      return { data: null };
    });
    const response = await updateSession(request("/"));
    expect(response.headers.get("x-middleware-rewrite")).toMatch(/\/inicio$/);
    expect(response.cookies.get("sb")?.value).toBe("1");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("redirects the MFA challenge path without a session", async () => {
    vi.stubEnv("NEXT_PUBLIC_SHOW_LANDING", "true");
    signedIn(false);
    const response = await updateSession(request("/iniciar-sesion/verificacion"));
    expect(response.status).toBe(307);
    expect(locationOf(response)?.pathname).toBe("/iniciar-sesion");
  });

  it("does not expose the landing route directly", async () => {
    vi.stubEnv("NEXT_PUBLIC_SHOW_LANDING", "true");
    signedIn(false);
    for (const path of ["/inicio", "/inicio/x"]) {
      const response = await updateSession(request(path));
      expect(response.status, path).toBe(307);
      expect(locationOf(response)?.pathname, path).toBe("/iniciar-sesion");
    }
  });

  it.each(["TRUE", "1"])("redirects `/` to login when the flag is %j", async (flag) => {
    vi.stubEnv("NEXT_PUBLIC_SHOW_LANDING", flag);
    signedIn(false);
    const response = await updateSession(request("/"));
    expect(response.status).toBe(307);
    expect(locationOf(response)?.pathname).toBe("/iniciar-sesion");
  });
});
