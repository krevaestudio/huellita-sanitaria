import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { MFA_CHALLENGE_PATH } from "@/lib/auth/mfa";
import { safeNextPath } from "@/lib/auth/next-path";
import { LANDING_PATH, shouldShowLanding } from "@/lib/landing";
import type { Database } from "./database.types";
import { getSupabaseEnv } from "./env";

// `/invitacion/<token>` is public so a signed-out invitee can reach the sign-in/sign-up links that
// carry the token back; accepting still requires a session. `/acerca-de`, `/donar` and
// `/refugios/<slug>` (public pages of shelters) are open to everyone.
// `/autenticacion/confirmar` verifies email links before any session exists; `/recuperar-contrasena` asks for one.
// `/iniciar-sesion/verificacion` (under `/iniciar-sesion`) is for a signed-in session that still owes the second factor.
const PUBLIC_PATHS = ["/iniciar-sesion", "/crear-cuenta", "/invitacion", "/invitacion-organizacion", "/adopcion", "/acerca-de", "/donar", "/refugios", "/autenticacion/confirmar", "/recuperar-contrasena"];

export async function updateSession(request: NextRequest) {
  const { url, publishableKey } = getSupabaseEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        // Responses carrying auth cookies must not be cached.
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Do not run code between createServerClient and getClaims(): it refreshes the session.
  const { data } = await supabase.auth.getClaims();
  const isAuthenticated = Boolean(data?.claims);
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  // `/` shows the landing (same address, no redirect) to a visitor without a session, only on
  // installations that turned it on. Literal env reference so Next.js inlines it at build time.
  if (shouldShowLanding({ flag: process.env.NEXT_PUBLIC_SHOW_LANDING, isAuthenticated, pathname })) {
    return carryCookies(response, NextResponse.rewrite(new URL(LANDING_PATH, request.nextUrl.origin)));
  }
  if (!isAuthenticated && (!isPublic || pathname === MFA_CHALLENGE_PATH)) {
    return redirectPreservingCookies(request, response, "/iniciar-sesion");
  }
  if (isAuthenticated && (pathname === "/iniciar-sesion" || pathname === "/crear-cuenta")) {
    // Already signed in: continue where the link pointed (e.g. an invite), same-origin only.
    return redirectPreservingCookies(request, response, safeNextPath(request.nextUrl.searchParams.get("next")));
  }

  return response;
}

/** `path` must be a same-origin relative path (it may carry a query string). */
function redirectPreservingCookies(request: NextRequest, from: NextResponse, path: string) {
  return carryCookies(from, NextResponse.redirect(new URL(path, request.nextUrl.origin)));
}

/** Copies the refreshed session cookies and cache headers onto a redirect or rewrite. */
function carryCookies(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach((cookie) => to.cookies.set(cookie));
  const cacheControl = from.headers.get("cache-control");
  if (cacheControl) to.headers.set("cache-control", cacheControl);
  return to;
}
