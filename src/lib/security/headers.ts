export type SecurityHeadersInput = {
  /** NEXT_PUBLIC_SUPABASE_URL as seen at build time. */
  supabaseUrl: string | undefined;
  /** process.env.NODE_ENV */
  env: string | undefined;
};

export type Header = { key: string; value: string };

export function supabaseOrigins(url: string | undefined): { http: string; ws: string } | null {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  return {
    http: parsed.origin,
    ws: `${parsed.protocol === "https:" ? "wss:" : "ws:"}//${parsed.host}`,
  };
}

/**
 * Content-Security-Policy for the whole app.
 *
 * Tradeoff: scripts and styles allow 'unsafe-inline' instead of a per-request nonce. Next.js only
 * injects nonces while rendering a request, so a nonce-based policy forces every page to render
 * dynamically and is incompatible with the static shells of Cache Components / Partial
 * Prerendering (see node_modules/next/dist/docs/app/guides/content-security-policy.md). React
 * escapes rendered content and the app never injects raw HTML, so the remaining protection
 * (no third-party script origins, no plugins, no framing, restricted form targets) is kept.
 */
export function buildContentSecurityPolicy({ supabaseUrl, env }: SecurityHeadersInput): string {
  const isDev = env === "development";
  const supabase = supabaseOrigins(supabaseUrl);

  const directives: [string, ...string[]][] = [
    ["default-src", "'self'"],
    // React uses eval in development to rebuild server error stacks in the browser.
    ["script-src", "'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : [])],
    ["style-src", "'self'", "'unsafe-inline'"],
    // Document previews use short-lived signed Storage URLs.
    ["img-src", "'self'", "data:", "blob:", ...(supabase ? [supabase.http] : [])],
    ["font-src", "'self'"],
    ["connect-src", "'self'", ...(supabase ? [supabase.http, supabase.ws] : [])],
    // The PDF preview iframe loads a signed Storage URL.
    ["frame-src", ...(supabase ? [supabase.http] : ["'none'"])] as [string, ...string[]],
    ["object-src", "'none'"],
    ["base-uri", "'self'"],
    ["form-action", "'self'"],
    ["frame-ancestors", "'none'"],
  ];
  // Only when the backend itself is served over TLS; a local http stack would break otherwise.
  if (env === "production" && supabase?.http.startsWith("https:")) {
    directives.push(["upgrade-insecure-requests"]);
  }
  return directives.map((d) => d.join(" ")).join("; ");
}

export function buildSecurityHeaders(input: SecurityHeadersInput): Header[] {
  const headers: Header[] = [
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy(input) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "DENY" },
    // The upload form uses a plain file picker (no `capture`), so the camera stays blocked too.
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  ];
  if (input.env === "production") {
    headers.push({ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" });
  }
  return headers;
}
