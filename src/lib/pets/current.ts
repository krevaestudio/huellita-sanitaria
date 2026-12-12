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
