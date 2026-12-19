import { describe, expect, it } from "vitest";
import { shelterPageContent } from "./public-sections";

const nameOnly = { description: null, whatsapp: null, instagram: null, address: null, hasDonation: false, animals: 0 } as const;
const complete = { description: "We rescue.", whatsapp: "+54 341 555 0142", instagram: "elrefugio", address: "Bv. Segui 4200", hasDonation: true, animals: 5 } as const;

describe("shelterPageContent", () => {
  it("lists every section in page order, even when the page only has the shelter's name", () => {
    expect(shelterPageContent(nameOnly).sections).toEqual(["animales", "adoptar", "donar", "contacto"]);
    expect(shelterPageContent(complete).sections).toEqual(["animales", "adoptar", "donar", "contacto"]);
  });

  it("shows the description, or a placeholder when it is missing or blank", () => {
    expect(shelterPageContent(complete).description).toBe("real");
    expect(shelterPageContent(nameOnly).description).toBe("placeholder");
    expect(shelterPageContent({ ...complete, description: "  \n " }).description).toBe("placeholder");
  });

  it("decides each contact field on its own", () => {
    expect(shelterPageContent(complete).contact).toEqual({ whatsapp: "real", instagram: "real", address: "real" });
    expect(shelterPageContent(nameOnly).contact).toEqual({ whatsapp: "placeholder", instagram: "placeholder", address: "placeholder" });
    expect(shelterPageContent({ ...nameOnly, instagram: "elrefugio", address: " " }).contact).toEqual({
      whatsapp: "placeholder",
      instagram: "real",
      address: "placeholder",
    });
  });

  it("shows animals when there are some, ghosts when there are none, and says when they could not be loaded", () => {
    expect(shelterPageContent(complete).animals).toBe("real");
    expect(shelterPageContent(nameOnly).animals).toBe("placeholder");
    expect(shelterPageContent({ ...complete, animals: "error" }).animals).toBe("error");
  });

  it("shows the donation panel only with a donation method, and links Donar as a button or a plain link", () => {
    expect(shelterPageContent(complete)).toMatchObject({ donation: "real", donateNav: "button" });
    expect(shelterPageContent(nameOnly)).toMatchObject({ donation: "placeholder", donateNav: "link" });
  });

  it("offers Donar and WhatsApp in the hero when the shelter has them, and Cómo adoptar when it has neither", () => {
    expect(shelterPageContent(complete).heroActions).toEqual(["donate", "whatsapp"]);
    expect(shelterPageContent({ ...nameOnly, hasDonation: true }).heroActions).toEqual(["donate"]);
    expect(shelterPageContent({ ...nameOnly, whatsapp: "+54 341 555 0142" }).heroActions).toEqual(["whatsapp"]);
    expect(shelterPageContent(nameOnly).heroActions).toEqual(["adopt"]);
  });
});
