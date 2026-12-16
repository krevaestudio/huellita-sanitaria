import { describe, expect, it } from "vitest";
import { isOrganizationStorageError } from "./upload-error";

describe("isOrganizationStorageError", () => {
  it("detects the quota trigger as the Storage API reports it", () => {
    expect(isOrganizationStorageError({ message: "new row violates... database error, code: 54000", statusCode: "500" })).toBe(true);
    expect(isOrganizationStorageError({ message: "database error, code: 54000" })).toBe(true);
    expect(isOrganizationStorageError({ message: "organization_storage_full" })).toBe(true);
  });
  it("detects a refused organization path", () => {
    expect(isOrganizationStorageError({ message: "invalid_storage_path" })).toBe(true);
  });
  it("ignores other failures", () => {
    expect(isOrganizationStorageError({ message: "Failed to fetch" })).toBe(false);
    expect(isOrganizationStorageError({ message: "database error, code: 42501" })).toBe(false);
    expect(isOrganizationStorageError({ message: "The resource already exists" })).toBe(false);
    expect(isOrganizationStorageError({})).toBe(false);
    expect(isOrganizationStorageError(null)).toBe(false);
    expect(isOrganizationStorageError("54000")).toBe(false);
  });
});
