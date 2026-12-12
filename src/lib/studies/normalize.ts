// Normalized analyte keys let results from different labs ("Hto", "Hematocrito") line up over time.
const ALIASES: Record<string, string[]> = {
  hct: ["hematocrito", "hto", "hct"],
  hgb: ["hemoglobina", "hb", "hgb"],
  rbc: ["globulos rojos", "eritrocitos", "hematies", "gr", "rbc"],
  wbc: ["globulos blancos", "leucocitos", "gb", "wbc"],
  plt: ["plaquetas", "plt"],
  mcv: ["vcm", "mcv", "volumen corpuscular medio"],
  mch: ["hcm", "mch", "hemoglobina corpuscular media"],
  mchc: ["chcm", "mchc", "concentracion de hemoglobina corpuscular media"],
  urea: ["urea"],
  creatinine: ["creatinina", "crea"],
  glucose: ["glucosa", "glucemia", "glu"],
  alt: ["alt", "gpt", "tgp", "alt gpt", "gpt alt", "alanina aminotransferasa"],
  ast: ["ast", "got", "tgo", "ast got", "got ast", "aspartato aminotransferasa"],
  alp: ["fas", "fal", "fosfatasa alcalina", "alp"],
  ggt: ["ggt", "gamma glutamil transferasa", "gamma gt"],
  cholesterol: ["colesterol", "colesterol total"],
  triglycerides: ["trigliceridos"],
  total_protein: ["proteinas totales"],
  albumin: ["albumina", "albuminas", "alb"],
  globulin: ["globulinas", "globulina"],
  amylase: ["amilasa"],
  ca: ["calcio", "calcio total", "ca"],
  p: ["fosforo", "fosforo inorganico"],
  mg: ["magnesio"],
  na: ["sodio", "na"],
  k: ["potasio", "k"],
  cl: ["cloro", "cloruro", "cl"],
  ft4: ["t4 libre", "t4l", "ft4"],
  cortisol: ["cortisol basal", "cortisol"],
  usg: ["densidad urinaria", "densidad", "usg"],
  upc: [
    "relacion proteina creatinina urinaria",
    "relacion proteina creatinina",
    "relacion proteinuria creatinuria",
    "rpc",
    "rpcu",
    "upc",
  ],
  uccr: ["relacion cortisol creatinina urinaria", "relacion cortisol creatinina", "rcc", "uccr"],
};

const CODE_BY_ALIAS = new Map(Object.entries(ALIASES).flatMap(([code, names]) => names.map((name) => [name, code] as const)));

/** Lowercase, accent-free words separated by single spaces. */
function key(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    // Dotted abbreviations ("G.G.T.", "V.C.M.") read as one word.
    .replace(/\./g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Accent-free snake_case slug, e.g. "Lipasa pancreática" → "lipasa_pancreatica". */
export function slugify(text: string): string {
  return key(text).replace(/ /g, "_");
}

/** Codes that only exist in urine, so they never need the urine prefix. */
const URINE_ONLY_CODES = new Set(["usg", "upc", "uccr"]);
export const URINE_CODE_PREFIX = "urine_";

function baseCode(name: string): { code: string; known: boolean } {
  const outside = name.replace(/\([^)]*\)/g, " ");
  const inside = [...name.matchAll(/\(([^)]*)\)/g)].map((match) => match[1]);
  for (const candidate of [name, outside, ...inside]) {
    const code = CODE_BY_ALIAS.get(key(candidate));
    if (code) return { code, known: true };
  }
  return { code: slugify(name), known: false };
}

/**
 * Map a printed analyte name to its normalized code; unknown names are slugified.
 * In a urinalysis, names shared with blood analytes ("Leucocitos", "Glucosa") get the
 * `urine_` prefix so the two histories never mix. Other panels keep their historical codes.
 */
export function analyteCode(name: string, panel?: string | null): string {
  const { code, known } = baseCode(name);
  if (panel === "urinalysis" && known && !URINE_ONLY_CODES.has(code)) return URINE_CODE_PREFIX + code;
  return code;
}
