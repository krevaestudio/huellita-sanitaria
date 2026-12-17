import { describe, expect, it } from "vitest";
import {
  bannerCrop,
  bannerPath,
  bannerUrl,
  instagramUrl,
  isBannerPath,
  parseProfileInput,
  publicDonationPath,
  publicProfilePath,
  suggestSlug,
  unusedBanners,
  whatsappUrl,
} from "./profile";

const ORG = "11111111-1111-4111-8111-111111111111";
const FILE = "22222222-2222-4222-8222-222222222222";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries({ slug: "el-refugio", ...values })) data.set(key, value);
  return data;
}

function parsed(values: Record<string, string>) {
  const result = parseProfileInput(form(values));
  return result.ok ? result.value : result.error;
}

describe("suggestSlug", () => {
  it.each([
    ["El Refugio", "el-refugio"],
    ["Rescates de Lucía", "rescates-de-lucia"],
    ["  Ñandú & Cía.  ", "nandu-cia"],
    ["a".repeat(39) + " bc", "a".repeat(39)],
    ["¡!", ""],
  ])("turns %j into %j", (name, slug) => {
    expect(suggestSlug(name)).toBe(slug);
  });
});

describe("parseProfileInput", () => {
  it("trims the values and clears the blank ones", () => {
    expect(
      parsed({ slug: " El-Refugio ", description: " Hola ", whatsapp: " +54 9 341 555 0142 ", instagram: "", address: "  " }),
    ).toEqual({ slug: "el-refugio", description: "Hola", whatsapp: "+54 9 341 555 0142", instagram: null, address: null });
  });

  it.each(["", "ab", "con espacio", "-patitas", "patitas-", "pati--tas", "ñandú", "a".repeat(41)])(
    "rejects the address %j",
    (slug) => expect(parsed({ slug })).toBe("invalidSlug"),
  );

  it.each(["341 555 0142", "+54 9 341", "+54 9 341 555 0142 int 3", "+1234567890123456"])(
    "rejects the WhatsApp number %j",
    (whatsapp) => expect(parsed({ whatsapp })).toBe("invalidWhatsapp"),
  );

  it.each([
    "elrefugio.rosario",
    "@ElRefugio.Rosario",
    "instagram.com/elrefugio.rosario",
    "https://www.instagram.com/elrefugio.rosario/?hl=es",
  ])("reads the Instagram user from %j", (instagram) => {
    expect(parsed({ instagram })).toMatchObject({ instagram: "elrefugio.rosario" });
  });

  it.each(["con espacio", "https://example.com/elrefugio", "https://instagram.com/", "a".repeat(31)])(
    "rejects the Instagram user %j",
    (instagram) => expect(parsed({ instagram })).toBe("invalidInstagram"),
  );

  it("limits the length of the texts", () => {
    expect(parsed({ description: "a".repeat(601) })).toBe("descriptionTooLong");
    expect(parsed({ address: "a".repeat(201) })).toBe("addressTooLong");
  });

  it("counts a line break as one character, as the browser does", () => {
    const description = `${"a".repeat(299)}\r\n${"b".repeat(300)}`;
    expect(parsed({ description })).toMatchObject({ description: description.replace("\r\n", "\n") });
  });
});

describe("links", () => {
  it("builds the public addresses", () => {
    expect(publicProfilePath("el-refugio")).toBe("/refugios/el-refugio");
    expect(publicDonationPath("el-refugio")).toBe("/refugios/el-refugio/donar");
    expect(whatsappUrl("+54 9 (341) 555-0142")).toBe("https://wa.me/5493415550142");
    expect(instagramUrl("elrefugio.rosario")).toBe("https://www.instagram.com/elrefugio.rosario/");
  });

  it("names the banner after its organization and points to its public address", () => {
    const path = bannerPath(ORG, FILE);
    expect(path).toBe(`${ORG}/${FILE}.jpg`);
    expect(isBannerPath(ORG, path)).toBe(true);
    expect(isBannerPath(FILE, path)).toBe(false);
    expect(isBannerPath(ORG, `${ORG}/../x.jpg`)).toBe(false);
    expect(bannerUrl("https://db.example.test/", path)).toBe(
      `https://db.example.test/storage/v1/object/public/organization-banners/${ORG}/${FILE}.jpg`,
    );
  });
});

describe("unusedBanners", () => {
  it("lists every file of the organization except the banner in use", () => {
    expect(unusedBanners(ORG, ["a.jpg", "b.jpg", "c.png"], `${ORG}/b.jpg`)).toEqual([`${ORG}/a.jpg`, `${ORG}/c.png`]);
    expect(unusedBanners(ORG, ["a.jpg"], null)).toEqual([`${ORG}/a.jpg`]);
    expect(unusedBanners(ORG, [], null)).toEqual([]);
  });
});

describe("bannerCrop", () => {
  it.each([
    ["a wide photo", 4000, 1000, { x: 500, y: 0, width: 3000, height: 1000 }],
    ["a phone photo", 3000, 4000, { x: 0, y: 1500, width: 3000, height: 1000 }],
    ["an exact banner", 1500, 500, { x: 0, y: 0, width: 1500, height: 500 }],
  ])("centres %s", (_name, width, height, crop) => {
    expect(bannerCrop(width, height)).toEqual(crop);
  });
});
