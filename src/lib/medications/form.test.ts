import { describe, expect, it } from "vitest";
import { parseMedicationInfo, parseRegimen } from "./form";
import { AS_NEEDED, OTHER } from "./presets";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

describe("parseMedicationInfo", () => {
  it("trims fields and turns blanks into null", () => {
    expect(
      parseMedicationInfo(
        form({ name: " Trilobech ", purpose: " Cushing ", active_ingredient: "trilostano", strength: " ", prescriber: "", notes: "" }),
      ),
    ).toEqual({
      ok: true,
      value: { name: "Trilobech", purpose: "Cushing", active_ingredient: "trilostano", strength: null, prescriber: null, notes: null },
    });
  });
  it("leaves purpose empty when missing", () => {
    const result = parseMedicationInfo(form({ name: "Trilobech" }));
    expect(result.ok && result.value.purpose).toBeNull();
  });
  it("requires a name", () => {
    expect(parseMedicationInfo(form({ name: "  " }))).toEqual({ ok: false, error: "nameRequired" });
  });
});

describe("parseRegimen", () => {
  const valid = {
    dose_choice: "1/4",
    dose_other: "",
    frequency_choice: "12",
    frequency_other: "",
    starts_on: "2026-10-15",
    ends_on: "",
    instructions: " con comida ",
  };

  it("parses a complete regimen", () => {
    expect(parseRegimen(form(valid))).toEqual({
      ok: true,
      value: { dose: "1/4", frequency_hours: 12, starts_on: "2026-10-15", ends_on: null, instructions: "con comida" },
    });
  });
  it("accepts Other values and as-needed", () => {
    const other = parseRegimen(form({ ...valid, dose_choice: OTHER, dose_other: "2", frequency_choice: OTHER, frequency_other: "36" }));
    expect(other.ok && other.value).toMatchObject({ dose: "2", frequency_hours: 36 });
    const asNeeded = parseRegimen(form({ ...valid, frequency_choice: AS_NEEDED }));
    expect(asNeeded.ok && asNeeded.value.frequency_hours).toBeNull();
  });
  it.each([
    [{ dose_choice: "" }, "doseRequired"],
    [{ dose_choice: OTHER, dose_other: " " }, "doseRequired"],
    [{ frequency_choice: "" }, "frequencyRequired"],
    [{ frequency_choice: OTHER, frequency_other: "0" }, "invalidFrequency"],
    [{ starts_on: "" }, "startRequired"],
    [{ starts_on: "2026-02-30" }, "invalidDate"],
    [{ ends_on: "2026-10-14" }, "endBeforeStart"],
  ])("rejects %o with %s", (override, error) => {
    expect(parseRegimen(form({ ...valid, ...override }))).toEqual({ ok: false, error });
  });
});
