import { isUuid } from "@/lib/documents/metadata";

/** Cookie holding the id of the pet the user last selected. Only a hint: always checked against membership. */
export const CURRENT_PET_COOKIE = "current_pet_id";
/** One year, in seconds. */
export const CURRENT_PET_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/**
 * Picks the current pet from the pets the user belongs to (as returned under RLS):
 * the cookie's pet when it is one of them, otherwise the first one, or null when there are none.
 */
export function selectCurrentPet<T extends { id: string }>(pets: readonly T[], cookieId: string | undefined): T | null {
  return (cookieId && pets.find((pet) => pet.id === cookieId)) || pets[0] || null;
}

type Lookup<T> = { data: T | null; error: { message?: string } | null };

/**
 * The pets to offer and the current one. An organization can have hundreds of animals, so they are
 * not in `personal`: only the one in the cookie is looked up or, for someone without personal pets,
 * the first one. A failed lookup is reported instead of showing a different pet.
 */
export async function resolveCurrentPet<T extends { id: string }>(
  personal: readonly T[],
  cookieId: string | undefined,
  lookups: { byId: (id: string) => Promise<Lookup<T>>; first: () => Promise<Lookup<T>> },
): Promise<{ pets: T[]; current: T | null; error: Lookup<T>["error"] }> {
  const result = (animal: T | null) => {
    const pets = animal ? [...personal, animal] : [...personal];
    return { pets, current: selectCurrentPet(pets, animal?.id ?? cookieId), error: null };
  };
  if (cookieId && isUuid(cookieId) && !personal.some((pet) => pet.id === cookieId)) {
    const { data, error } = await lookups.byId(cookieId);
    if (error) return { pets: [...personal], current: null, error };
    if (data) return result(data);
  }
  if (personal.length > 0) return result(null);
  const { data, error } = await lookups.first();
  return error ? { pets: [], current: null, error } : result(data);
}
