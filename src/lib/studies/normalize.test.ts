import { describe, expect, it } from "vitest";
import { analyteCode, URINE_CODE_PREFIX } from "./normalize";

describe("analyteCode", () => {
  it.each([
    ["Hematocrito", "hct"],
    ["HTO", "hct"],
    ["Hemoglobina", "hgb"],
    ["Hb", "hgb"],
    ["Glóbulos rojos", "rbc"],
    ["GLOBULOS  BLANCOS", "wbc"],
    ["Leucocitos", "wbc"],
    ["Plaquetas", "plt"],
    ["Urea", "urea"],
    ["Creatinina", "creatinine"],
    ["Glucemia", "glucose"],
    ["Glucosa", "glucose"],
    ["ALT", "alt"],
    ["GPT", "alt"],
    ["TGP", "alt"],
    ["ALT (GPT)", "alt"],
    ["AST", "ast"],
    ["GOT", "ast"],
    ["TGO", "ast"],
    ["FAS", "alp"],
    ["Fosfatasa alcalina", "alp"],
    ["GGT", "ggt"],
    ["Colesterol", "cholesterol"],
    ["Triglicéridos", "triglycerides"],
    ["Proteínas totales", "total_protein"],
    ["Albúmina", "albumin"],
    ["Globulinas", "globulin"],
    ["Amilasa", "amylase"],
    ["Calcio", "ca"],
    ["Fósforo", "p"],
    ["Magnesio", "mg"],
    ["Sodio", "na"],
    ["Potasio", "k"],
    ["Cloro", "cl"],
    ["T4 libre", "ft4"],
    ["Cortisol basal", "cortisol"],
    ["Densidad urinaria", "usg"],
    ["Densidad", "usg"],
    ["Relación proteína/creatinina urinaria", "upc"],
    ["UPC", "upc"],
    ["Relación cortisol/creatinina urinaria", "uccr"],
  ])("maps %s to %s", (name, code) => {
    expect(analyteCode(name)).toBe(code);
  });

  it("ignores case, accents and extra spaces", () => {
    expect(analyteCode("  fosforo ")).toBe("p");
    expect(analyteCode("TRIGLICERIDOS")).toBe("triglycerides");
    expect(analyteCode("proteinas   totales")).toBe("total_protein");
  });

  it("uses the name outside or inside parentheses", () => {
    expect(analyteCode("Hematocrito (%)")).toBe("hct");
    expect(analyteCode("Fosfatasa alcalina (FAS)")).toBe("alp");
  });

  it("treats dotted abbreviations and lab-specific spellings as the same analyte", () => {
    expect(analyteCode("G.G.T.")).toBe("ggt");
    expect(analyteCode("V.C.M.")).toBe("mcv");
    expect(analyteCode("H.C.M.")).toBe("mch");
    expect(analyteCode("C.H.C.M.")).toBe("mchc");
    expect(analyteCode("Albúminas")).toBe("albumin");
    expect(analyteCode("Relación proteinuria/creatinuria")).toBe("upc");
  });

  it("slugifies unknown names", () => {
    expect(analyteCode("Lipasa pancreática")).toBe("lipasa_pancreatica");
    expect(analyteCode("  Cuerpos cetónicos (orina) ")).toBe("cuerpos_cetonicos_orina");
    expect(analyteCode("")).toBe("");
  });
});

describe("analyteCode with a panel", () => {
  it("keeps urine values apart from blood analytes with the same printed name", () => {
    expect(analyteCode("Leucocitos", "urinalysis")).toBe("urine_wbc");
    expect(analyteCode("Glucosa", "urinalysis")).toBe("urine_glucose");
    expect(analyteCode("Hematíes", "urinalysis")).toBe("urine_rbc");
    expect(URINE_CODE_PREFIX).toBe("urine_");
  });

  it("leaves urine-specific codes and unknown urine names unchanged", () => {
    expect(analyteCode("Densidad", "urinalysis")).toBe("usg");
    expect(analyteCode("UPC", "urinalysis")).toBe("upc");
    expect(analyteCode("Relación cortisol/creatinina urinaria", "urinalysis")).toBe("uccr");
    expect(analyteCode("Cuerpos cetónicos", "urinalysis")).toBe("cuerpos_cetonicos");
    expect(analyteCode("", "urinalysis")).toBe("");
  });

  it("keeps the historical codes for every other panel", () => {
    expect(analyteCode("Leucocitos", "hemogram")).toBe("wbc");
    expect(analyteCode("Glucosa", "biochemistry")).toBe("glucose");
    expect(analyteCode("Glucosa", "other")).toBe("glucose");
    expect(analyteCode("Glucosa", null)).toBe("glucose");
    expect(analyteCode("Glucosa", "")).toBe("glucose");
  });
});
