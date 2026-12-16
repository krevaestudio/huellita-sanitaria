import { resolveDonateUrl } from "@/lib/project";

export type DonationLinkView = { kind: "link"; href: string; label: string } | { kind: "text"; text: string };

/**
 * How to show an organization's donation link (0017: one free field, a URL or a bank alias).
 * Only a value that parses as an http(s) URL becomes a link; anything else (an alias, or a
 * `javascript:` or `data:` value an admin typed) is plain text and never reaches an href.
 */
export function describeDonationLink(value: string | null | undefined): DonationLinkView | null {
  const text = value?.trim();
  if (!text) return null;
  const href = resolveDonateUrl(text);
  return href ? { kind: "link", href, label: href } : { kind: "text", text };
}
