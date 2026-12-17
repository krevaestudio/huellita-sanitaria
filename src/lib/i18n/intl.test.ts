import { afterEach, describe, expect, it, vi } from "vitest";

/** The formatters as they behave in an install built with this `NEXT_PUBLIC_APP_LOCALE`. */
async function formatters(appLocale: string) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_APP_LOCALE", appLocale);
  const [intl, studies, dates, documents, presets] = await Promise.all([
    import("./intl"),
    import("@/lib/studies/format"),
    import("@/lib/medications/dates"),
    import("@/lib/documents/metadata"),
    import("@/lib/medications/presets"),
  ]);
  const labels = { every: "{hours} h", asNeeded: "", weekly: "" };
  return {
    number: studies.formatNumber(0.5),
    date: dates.formatDate("2026-12-31"),
    documentDate: documents.formatDocumentDate("2026-12-31"),
    hours: presets.frequencyLabel(1.5, labels),
    // No time zone suffix: the viewer's own.
    moment: intl.formatLocalDateTime("2026-12-31T15:30:00"),
  };
}

describe("dates and numbers follow the app's language", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("uses Argentine formats in Spanish", async () => {
    expect(await formatters("es")).toEqual({
      number: "0,5",
      date: "31/12/2026",
      documentDate: "31/12/2026",
      hours: "1,5 h",
      moment: expect.stringMatching(/^31 dic 2026, 0?3:30\sp\.\sm\.$/),
    });
  });

  it("uses US formats in English", async () => {
    expect(await formatters("en")).toEqual({
      number: "0.5",
      date: "12/31/2026",
      documentDate: "12/31/2026",
      hours: "1.5 h",
      moment: expect.stringMatching(/^Dec 31, 2026, 3:30\sPM$/),
    });
  });
});
