// The owner pastes this prompt, together with the lab report, into their own AI assistant.
// The app never calls an AI service; it only parses the JSON answer pasted back.
// The prompt is always in Spanish, whatever the UI locale.

import { es } from "@/lib/i18n/es";
import { isSpecies } from "@/lib/pets/species";

/** Example answer embedded in the prompt; it must stay parseable by `parseExtraction`. */
export const EXTRACTION_EXAMPLE = `{
  "sampled_on": "2026-03-02",
  "lab": "Laboratorio Ejemplo",
  "results": [
    { "panel": "hemogram", "analyte": "Hematocrito", "value": 45.2, "unit": "%", "reference": "37 - 55", "method": null },
    { "panel": "biochemistry", "analyte": "Fosfatasa alcalina", "value": 357, "unit": "U/l", "reference": "20 - 155", "method": null },
    { "panel": "urinalysis", "analyte": "Glucosa", "value": "Negativo", "unit": null, "reference": "Negativo", "method": "Tira reactiva" }
  ]
}`;

export type PromptDocument = {
  title: string;
  documentDate: string | null;
  issuer: string | null;
  /** The pet's stored species; "other" or unknown values keep the prompt generic. */
  species: string;
};

function describePet(species: string): string {
  if (!isSpecies(species) || species === "other") return "una mascota";
  return `una mascota (especie: ${es.pets.species[species].toLowerCase()})`;
}

export function buildExtractionPrompt({ title, documentDate, issuer, species }: PromptDocument): string {
  const details = [`Documento: ${title}`];
  if (documentDate) details.push(`Fecha del documento: ${documentDate}`);
  if (issuer) details.push(`Emisor: ${issuer}`);

  return `Le adjunto el informe de un análisis de laboratorio veterinario de ${describePet(species)}.
${details.join("\n")}

Lea el informe completo y responda ÚNICAMENTE con un objeto JSON válido, sin texto antes ni después y sin comentarios, con esta forma exacta:

${EXTRACTION_EXAMPLE}

Reglas:
- "sampled_on": fecha de toma de la muestra en formato AAAA-MM-DD. Si no figura, use la fecha del informe.
- "lab": nombre del laboratorio, o null si no figura.
- "results": incluya todos los analitos del informe, uno por elemento, con el nombre ("analyte") tal como está impreso.
- "value": si el resultado es numérico, escríbalo como número JSON con punto decimal y sin separador de miles (por ejemplo, 2,5 se escribe 2.5 y 12.500 se escribe 12500). Si el resultado es cualitativo (por ejemplo "Negativo", "++" o "Escasas"), cópielo como texto tal como figura.
- "unit": unidad tal como figura, o null.
- "reference": valor o rango de referencia tal como está impreso (por ejemplo "5,5 - 8,5" o "<65"), o null si no figura.
- "method": método de medición si figura, o null.
- "panel": use uno de estos códigos: hemogram (hemograma), biochemistry (bioquímica), urinalysis (orina), endocrine (hormonas), other (cualquier otro).
- No invente valores ni agregue interpretaciones, diagnósticos o comentarios.
- No incluya nombres, números de documento o de matrícula, direcciones, teléfonos, correos ni ningún otro dato personal de personas (propietarios, veterinarios, firmantes). Incluya solo los valores del análisis, la fecha de la muestra y el nombre del laboratorio.`;
}
