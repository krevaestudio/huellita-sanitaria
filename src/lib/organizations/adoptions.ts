import { todayIn } from "@/lib/medications/dates";

/** Accept page of an adoption link (a `pet_invites` token, see 0022_adoptions.sql). */
export function adoptionPath(token: string): string {
  return `/adopcion/${token}`;
}

type AdoptedPet = { id: string; name: string; species: string; breed: string | null; microchip: string | null };

/** Adopted animals as the shelter's list shows them. `pets` is null when the owner just ended the access. */
export function adoptedAnimals(adoptions: readonly { adopted_at: string; intake_date: string | null; pets: AdoptedPet | null }[]) {
  return adoptions.flatMap(({ adopted_at, intake_date, pets }) =>
    pets ? [{ ...pets, shelter_status: "adopted", intake_date, adopted_on: todayIn(new Date(adopted_at)) }] : [],
  );
}
