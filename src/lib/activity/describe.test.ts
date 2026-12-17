import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/en";
import { es } from "@/lib/i18n/es";
import { ACTIVITY_ENTITIES, describeActivity, formatActivityTime, type ActivityEntry } from "./describe";

const entry = (overrides: Partial<ActivityEntry> = {}): ActivityEntry => ({
  actor_id: "user-c",
  actor_name: "Caro",
  action: "deleted",
  entity_type: "document",
  entity_label: "Blood test",
  ...overrides,
});

describe("describeActivity", () => {
  it("says who deleted which document, as in the user's example", () => {
    expect(describeActivity(entry(), es.activity, "user-o")).toBe("Caro borró el documento «Blood test»");
  });

  it("covers creations and edits", () => {
    expect(describeActivity(entry({ action: "created" }), es.activity, "user-o")).toBe(
      "Caro agregó el documento «Blood test»",
    );
    expect(describeActivity(entry({ action: "updated" }), es.activity, "user-o")).toBe(
      "Caro editó el documento «Blood test»",
    );
  });

  it("has a phrase for every logged entity in both languages", () => {
    for (const type of ACTIVITY_ENTITIES) {
      for (const strings of [es.activity, en.activity]) {
        const text = describeActivity(entry({ entity_type: type, entity_label: "X" }), strings, null);
        expect(text).toContain("«X»");
        expect(text).not.toContain("{");
      }
    }
    expect(describeActivity(entry({ entity_type: "lab_result", entity_label: "ALT (2026-03-01)" }), en.activity, null)).toBe(
      "Caro deleted the result «ALT (2026-03-01)»",
    );
  });

  it("marks the reader's own changes", () => {
    expect(describeActivity(entry({ actor_id: "user-o", actor_name: "owner@example.test" }), es.activity, "user-o")).toBe(
      "owner@example.test (vos) borró el documento «Blood test»",
    );
  });

  it("falls back when the actor or the label is unknown", () => {
    expect(describeActivity(entry({ actor_id: null, actor_name: null }), es.activity, "user-o")).toBe(
      "Alguien borró el documento «Blood test»",
    );
    expect(describeActivity(entry({ entity_label: null }), en.activity, null)).toBe("Caro deleted the document «untitled»");
  });

  it("describes unknown actions or entity types without inventing details", () => {
    expect(describeActivity(entry({ action: "archived" }), en.activity, null)).toBe("Caro made a change");
    expect(describeActivity(entry({ entity_type: "invoice" }), es.activity, null)).toBe("Caro hizo un cambio");
  });
});

describe("formatActivityTime", () => {
  it("shows the date and time in the configured time zone", () => {
    expect(formatActivityTime("2026-03-01T15:30:00Z", "es-AR", "America/Argentina/Buenos_Aires")).toBe(
      "01/03/2026, 12:30",
    );
  });
});
