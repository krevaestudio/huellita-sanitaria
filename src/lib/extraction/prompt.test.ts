import { describe, expect, it } from "vitest";
import { PANELS } from "@/lib/studies/panels";
import { parseExtraction } from "./parse";
import { buildExtractionPrompt, EXTRACTION_EXAMPLE } from "./prompt";

describe("buildExtractionPrompt", () => {
  const prompt = buildExtractionPrompt({
    title: "Perfil renal marzo",
    documentDate: "2026-03-02",
    issuer: "Lab Central",
    species: "cat",
  });

  it("names the document so the owner can match it with the attached file", () => {
    expect(prompt).toContain("Perfil renal marzo");
    expect(prompt).toContain("2026-03-02");
    expect(prompt).toContain("Lab Central");
  });

  it("omits document details that are missing", () => {
    const bare = buildExtractionPrompt({ title: "Análisis", documentDate: null, issuer: null, species: "dog" });
    expect(bare).toContain("Análisis");
    expect(bare).not.toContain("Fecha del documento");
    expect(bare).not.toContain("Emisor");
  });

  it("mentions the pet's species in Spanish instead of assuming a dog", () => {
    expect(prompt).toContain("de una mascota (especie: gato)");
    expect(prompt).not.toMatch(/perro/i);
  });

  it("stays generic when the species is other or unknown", () => {
    for (const species of ["other", "horse"]) {
      const generic = buildExtractionPrompt({ title: "Análisis", documentDate: null, issuer: null, species });
      expect(generic).toContain("veterinario de una mascota.");
      expect(generic).not.toContain("especie:");
    }
  });

  it("asks for JSON only, every panel code and no personal data", () => {
    expect(prompt).toMatch(/ÚNICAMENTE con un objeto JSON/);
    for (const panel of PANELS) expect(prompt).toContain(panel);
    expect(prompt).toMatch(/dato personal/);
    expect(prompt).toMatch(/punto decimal/);
  });

  it("embeds an example that the parser accepts", () => {
    expect(prompt).toContain(EXTRACTION_EXAMPLE);
    const parsed = parseExtraction(EXTRACTION_EXAMPLE);
    expect(parsed.ok && parsed.rows.length).toBe(3);
  });
});
