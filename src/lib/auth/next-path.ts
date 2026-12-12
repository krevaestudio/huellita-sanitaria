/**
 * Returns `value` when it is a same-origin relative path ("/..."), otherwise "/".
 * Rejects protocol-relative URLs ("//host"), backslashes (browsers treat "/\host" as "//host")
 * and control characters, so a `next` parameter can never redirect off-site.
 * The path is normalized with the URL parser so dot segments ("/..//host") cannot
 * resolve to a protocol-relative path after the check.
 */
const BASE = "http://localhost";

export function safeNextPath(value: unknown): string {
  if (typeof value !== "string") return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return "/";
  let url: URL;
  try {
    url = new URL(value, BASE);
  } catch {
    return "/";
  }
  if (url.origin !== BASE || url.pathname.startsWith("//")) return "/";
  return `${url.pathname}${url.search}${url.hash}`;
}
