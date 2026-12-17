/** Public page of an organization. Limits mirror the checks of `organization_profiles` (0025). */
export const MIN_SLUG_LENGTH = 3;
export const MAX_SLUG_LENGTH = 40;
export const MAX_DESCRIPTION_LENGTH = 600;
export const MAX_ADDRESS_LENGTH = 200;

/** Size the app saves banners at. The default banner (`public/banner-refugio.png`) has it too. */
export const BANNER_WIDTH = 1500;
export const BANNER_HEIGHT = 500;
export const BANNER_BUCKET = "organization-banners";
export const DEFAULT_BANNER = "/banner-refugio.png";

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const WHATSAPP_RE = /^\+[0-9][0-9 ()-]{6,28}$/;
const INSTAGRAM_RE = /^[a-z0-9._]{1,30}$/;

export type ProfileInput = {
  slug: string;
  description: string | null;
  whatsapp: string | null;
  instagram: string | null;
  address: string | null;
};
export type ProfileInputError =
  | "invalidSlug"
  | "descriptionTooLong"
  | "invalidWhatsapp"
  | "invalidInstagram"
  | "addressTooLong";

/** Address proposed for a new page: the name without accents, spaces or symbols. May be blank. */
export function suggestSlug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/^-+|-+$/g, "");
}

export function isSlug(value: string): boolean {
  return SLUG_RE.test(value) && value.length >= MIN_SLUG_LENGTH && value.length <= MAX_SLUG_LENGTH;
}

const digits = (value: string) => value.replace(/\D/g, "");

/** Accepts `user`, `@user` or the address of an Instagram profile. Null when it is none of them. */
function parseInstagramUser(value: string): string | null {
  const user = value.toLowerCase().replace(/^(https?:\/\/)?(www\.)?instagram\.com\/([^/?#]*).*$/, "$3").replace(/^@/, "");
  return INSTAGRAM_RE.test(user) ? user : null;
}

/** Reads the profile form. Blank values clear the field, except the address of the page. */
export function parseProfileInput(
  data: FormData,
): { ok: true; value: ProfileInput } | { ok: false; error: ProfileInputError } {
  const read = (name: string) => {
    const value = data.get(name);
    // Forms send line breaks as CRLF; the length limits count them as one character.
    return (typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : "") || null;
  };
  const slug = read("slug")?.toLowerCase() ?? "";
  if (!isSlug(slug)) return { ok: false, error: "invalidSlug" };
  const description = read("description");
  if (description && description.length > MAX_DESCRIPTION_LENGTH) return { ok: false, error: "descriptionTooLong" };
  const whatsapp = read("whatsapp");
  if (whatsapp) {
    const count = digits(whatsapp).length;
    if (!WHATSAPP_RE.test(whatsapp) || count < 8 || count > 15) return { ok: false, error: "invalidWhatsapp" };
  }
  const typedInstagram = read("instagram");
  const instagram = typedInstagram && parseInstagramUser(typedInstagram);
  if (typedInstagram && !instagram) return { ok: false, error: "invalidInstagram" };
  const address = read("address");
  if (address && address.length > MAX_ADDRESS_LENGTH) return { ok: false, error: "addressTooLong" };
  return { ok: true, value: { slug, description, whatsapp, instagram, address } };
}

export function publicProfilePath(slug: string): string {
  return `/refugios/${slug}`;
}

/** The short page to share when asking for donations. */
export function publicDonationPath(slug: string): string {
  return `${publicProfilePath(slug)}/donar`;
}

export function whatsappUrl(number: string): string {
  return `https://wa.me/${digits(number)}`;
}

export function instagramUrl(user: string): string {
  return `https://www.instagram.com/${user}/`;
}

/** Object name of a new banner. The browser always saves it as JPEG. */
export function bannerPath(orgId: string, fileId: string): string {
  return `${orgId}/${fileId}.jpg`;
}

export function isBannerPath(orgId: string, path: string): boolean {
  return path.startsWith(`${orgId}/`) && /^[0-9a-f-]{36}\.jpg$/.test(path.slice(orgId.length + 1));
}

/** Paths of the files in an organization's folder that are not its banner. */
export function unusedBanners(orgId: string, fileNames: string[], current: string | null): string[] {
  return fileNames.map((name) => `${orgId}/${name}`).filter((path) => path !== current);
}

export function bannerUrl(supabaseUrl: string, path: string): string {
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${BANNER_BUCKET}/${path}`;
}

/** Part of a `width` × `height` image that fills the banner: the largest centred area with its shape. */
export function bannerCrop(width: number, height: number): { x: number; y: number; width: number; height: number } {
  const ratio = BANNER_WIDTH / BANNER_HEIGHT;
  const cropWidth = Math.min(width, height * ratio);
  const cropHeight = Math.min(height, width / ratio);
  return { x: (width - cropWidth) / 2, y: (height - cropHeight) / 2, width: cropWidth, height: cropHeight };
}
