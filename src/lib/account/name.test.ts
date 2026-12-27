import { describe, expect, it } from "vitest";
import { MAX_NAME_LENGTH, parseAccountName } from "./name";

describe("parseAccountName", () => {
  it("trims the name and joins inner whitespace", () => {
    expect(parseAccountName("  Ana   María\n")).toEqual({ ok: true, value: "Ana María" });
  });

  it.each([[""], ["   "], [null], [undefined]])("asks for a name when it is %j", (value) => {
    expect(parseAccountName(value)).toEqual({ ok: false, error: "missing" });
  });

  it("limits the length, counting characters like the database does", () => {
    expect(parseAccountName("🐶".repeat(MAX_NAME_LENGTH))).toMatchObject({ ok: true });
    expect(parseAccountName("a".repeat(MAX_NAME_LENGTH + 1))).toEqual({ ok: false, error: "tooLong" });
  });

  it("rejects control characters", () => {
    expect(parseAccountName("Ana\u0007")).toEqual({ ok: false, error: "invalid" });
  });

  it("rejects a name nobody could see", () => {
    expect(parseAccountName("\u200b")).toEqual({ ok: false, error: "invalid" });
    expect(parseAccountName("🐶")).toMatchObject({ ok: true });
  });
});
