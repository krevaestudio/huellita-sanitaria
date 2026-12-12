import { describe, expect, it } from "vitest";
import { canRemoveRejectedUpload, isUniqueViolation } from "./cleanup";

const pet = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";

describe("canRemoveRejectedUpload", () => {
  it("allows removing an unreferenced file under the pet folder", () => {
    expect(canRemoveRejectedUpload(pet, `${pet}/123-file.pdf`, false)).toBe(true);
  });
  it("never removes a file that a document row references", () => {
    expect(canRemoveRejectedUpload(pet, `${pet}/123-file.pdf`, true)).toBe(false);
  });
  it("never removes a file when the reference check failed", () => {
    expect(canRemoveRejectedUpload(pet, `${pet}/123-file.pdf`, null)).toBe(false);
  });
  it("never removes files outside the pet folder", () => {
    expect(canRemoveRejectedUpload(pet, "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/x.pdf", false)).toBe(false);
    expect(canRemoveRejectedUpload(pet, `${pet}x/x.pdf`, false)).toBe(false);
    expect(canRemoveRejectedUpload(pet, `${pet}/`, false)).toBe(false);
    expect(canRemoveRejectedUpload(pet, `${pet}/../other/x.pdf`, false)).toBe(false);
    expect(canRemoveRejectedUpload("not-a-uuid", "not-a-uuid/x.pdf", false)).toBe(false);
  });
});

describe("isUniqueViolation", () => {
  it("detects Postgres unique violations", () => {
    expect(isUniqueViolation({ code: "23505" })).toBe(true);
    expect(isUniqueViolation({ code: "23503" })).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
  });
});
