import { describe, expect, it } from "vitest";
import { selectCurrentPet } from "./current";

const luna = { id: "11111111-1111-4111-8111-111111111111", name: "Luna" };
const toby = { id: "22222222-2222-4222-8222-222222222222", name: "Toby" };

describe("selectCurrentPet", () => {
  it("uses the cookie pet when the user is a member", () => {
    expect(selectCurrentPet([luna, toby], toby.id)).toBe(toby);
  });
  it("ignores a cookie pet the user is not a member of and falls back to the first pet", () => {
    expect(selectCurrentPet([luna, toby], "33333333-3333-4333-8333-333333333333")).toBe(luna);
  });
  it("falls back to the first pet when there is no cookie", () => {
    expect(selectCurrentPet([luna, toby], undefined)).toBe(luna);
    expect(selectCurrentPet([luna, toby], "")).toBe(luna);
  });
  it("returns null when the user has no pets", () => {
    expect(selectCurrentPet([], luna.id)).toBeNull();
    expect(selectCurrentPet([], undefined)).toBeNull();
  });
});
