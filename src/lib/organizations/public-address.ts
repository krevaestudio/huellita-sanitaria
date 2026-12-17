import { isSlug } from "@/lib/organizations/profile";
import { resolveSiteUrl } from "@/lib/pets/invites";

/**
 * Where the public pages of a shelter live. Always at `/refugios/<slug>`; when the installation has
 * a domain for them, also at `<slug>.<domain>`, which is then the address the app shares.
 */
type Config = {
  /** NEXT_PUBLIC_SHELTERS_DOMAIN: a host without protocol, for example `example.org`. */
  domain: string | undefined;
  /** NEXT_PUBLIC_SITE_URL: where the app itself lives. */
  siteUrl: string | undefined;
};

// Referenced literally so Next.js can inline them in the browser bundle.
const environment: Config = {
  domain: process.env.NEXT_PUBLIC_SHELTERS_DOMAIN,
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
};

const LABEL = "[a-z0-9]([a-z0-9-]*[a-z0-9])?";
const DOMAIN_RE = new RegExp(`^${LABEL}(\\.${LABEL})*(:\\d{1,5})?$`);

/** The configured domain (with its port, if any), or null when it is missing or not a bare host. */
export function resolveSheltersDomain(value: string | undefined): string | null {
  const domain = value?.trim().toLowerCase() ?? "";
  return DOMAIN_RE.test(domain) ? domain : null;
}

const protocol = (domain: string) => (/(^|\.)localhost(:\d+)?$/.test(domain) ? "http:" : "https:");

/** What comes before the domain in a host, or null when the host belongs to the app. */
function subdomain(host: string, { domain: value, siteUrl }: Config): string | null {
  const domain = resolveSheltersDomain(value);
  if (!domain || !host.endsWith(`.${domain}`)) return null;
  const site = resolveSiteUrl(siteUrl);
  if (site && new URL(site).host === host) return null;
  const name = host.slice(0, -domain.length - 1);
  return name === "www" ? null : name;
}

function shelterAddress(slug: string, page: "" | "donar", config: Config): string {
  const domain = resolveSheltersDomain(config.domain);
  const host = `${slug}.${domain}`;
  if (domain && subdomain(host, config) === slug) return `${protocol(domain)}//${host}/${page}`;
  return `/refugios/${slug}${page && `/${page}`}`;
}

/** Address of a shelter's page: absolute on its subdomain, otherwise a path of the app. */
export function profileAddress(slug: string, config: Config = environment): string {
  return shelterAddress(slug, "", config);
}

/** The short page to share when asking for donations. */
export function donationAddress(slug: string, config: Config = environment): string {
  return shelterAddress(slug, "donar", config);
}

/** Address of a page of the app, for links that may be shown on a shelter's subdomain. */
export function platformAddress(path: string, config: Config = environment): string {
  const domain = resolveSheltersDomain(config.domain);
  if (!domain) return path;
  return `${resolveSiteUrl(config.siteUrl) ?? `${protocol(domain)}//${domain}`}${path}`;
}

/** An address as people write it: without the protocol or the last slash. */
export function displayAddress(address: string): string {
  return address.replace(/^https?:\/\/([^/]+)\/?/, (_, host: string) => host + (address.endsWith(`${host}/`) ? "" : "/"));
}

/**
 * Page that a request to a shelter's subdomain shows, or null when the host is not one. Only the
 * shelter's two pages live there: the app, with its sign-in, never answers on an address that
 * belongs to a shelter.
 */
export function shelterRoute(host: string | null, pathname: string, config: Config = environment): string | null {
  const name = host && subdomain(host.toLowerCase(), config);
  if (!name) return null;
  // "-" is never a shelter: its page says that the address does not exist.
  if (!isSlug(name) || (pathname !== "/" && pathname !== "/donar")) return "/refugios/-";
  return `/refugios/${name}${pathname === "/" ? "" : pathname}`;
}
