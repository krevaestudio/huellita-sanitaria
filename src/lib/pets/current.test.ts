import { describe, expect, it, vi } from "vitest";
import { resolveCurrentPet, selectCurrentPet } from "./current";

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

describe("resolveCurrentPet", () => {
  const shelterCat = { id: "33333333-3333-4333-8333-333333333333", name: "Gato del refugio" };
  const found = (pet: typeof luna | null) => vi.fn().mockResolvedValue({ data: pet, error: null });
  const failed = () => vi.fn().mockResolvedValue({ data: null, error: { message: "unavailable" } });

  it("uses the personal pets without looking for organization animals", async () => {
    const lookups = { byId: found(shelterCat), first: found(shelterCat) };
    expect(await resolveCurrentPet([luna, toby], toby.id, lookups)).toEqual({ pets: [luna, toby], current: toby, error: null });
    expect(await resolveCurrentPet([luna], undefined, lookups)).toEqual({ pets: [luna], current: luna, error: null });
    expect(await resolveCurrentPet([luna], "not-an-id", lookups)).toMatchObject({ current: luna });
    expect(lookups.byId).not.toHaveBeenCalled();
    expect(lookups.first).not.toHaveBeenCalled();
  });

  it("adds the chosen organization animal to the personal pets", async () => {
    const byId = found(shelterCat);
    const result = await resolveCurrentPet([luna], shelterCat.id, { byId, first: failed() });
    expect(byId).toHaveBeenCalledWith(shelterCat.id);
    expect(result).toEqual({ pets: [luna, shelterCat], current: shelterCat, error: null });
  });

  it("goes back to the first personal pet when the chosen one is gone or not allowed", async () => {
    const first = found(shelterCat);
    expect(await resolveCurrentPet([luna], shelterCat.id, { byId: found(null), first })).toEqual({
      pets: [luna],
      current: luna,
      error: null,
    });
    expect(first).not.toHaveBeenCalled();
  });

  it("shows the first organization animal to someone without personal pets", async () => {
    const first = found(shelterCat);
    const expected = { pets: [shelterCat], current: shelterCat, error: null };
    expect(await resolveCurrentPet([], undefined, { byId: failed(), first })).toEqual(expected);
    expect(await resolveCurrentPet([], luna.id, { byId: found(null), first })).toEqual(expected);
    expect(await resolveCurrentPet([], undefined, { byId: failed(), first: found(null) })).toEqual({
      pets: [],
      current: null,
      error: null,
    });
  });

  it("reports a failed lookup instead of showing another pet", async () => {
    const error = { message: "unavailable" };
    expect(await resolveCurrentPet([luna], shelterCat.id, { byId: failed(), first: found(null) })).toEqual({
      pets: [luna],
      current: null,
      error,
    });
    expect(await resolveCurrentPet([], undefined, { byId: found(null), first: failed() })).toEqual({
      pets: [],
      current: null,
      error,
    });
  });
});
