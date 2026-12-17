import { describe, expect, it } from "vitest";
import { bannerCrop, instagramUrl, parseProfileInput, suggestSlug, whatsappUrl } from "./profile";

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
  it("builds the contact addresses", () => {
    expect(whatsappUrl("+54 9 (341) 555-0142")).toBe("https://wa.me/5493415550142");
    expect(instagramUrl("elrefugio.rosario")).toBe("https://www.instagram.com/elrefugio.rosario/");
  });

  it("starts the WhatsApp message with a text", () => {
    expect(whatsappUrl("+54 341 555 0142", "Hola, ¿Kira & Milo?")).toBe(
      "https://wa.me/543415550142?text=Hola%2C%20%C2%BFKira%20%26%20Milo%3F",
    );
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
