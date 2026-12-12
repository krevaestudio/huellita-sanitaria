/**
 * Returns `value` when it is a same-origin relative path ("/..."), otherwise "/".
 * Rejects protocol-relative URLs ("//host"), backslashes (browsers treat "/\host" as "//host")
 * and control characters, so a `next` parameter can never redirect off-site.
 */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string") return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return "/";
  return value;
}
