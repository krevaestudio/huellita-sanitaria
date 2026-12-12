import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { CURRENT_PET_COOKIE, CURRENT_PET_COOKIE_MAX_AGE, selectCurrentPet } from "@/lib/pets/current";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export type CurrentPet = Pick<Tables<"pets">, "id" | "name" | "species" | "breed" | "weight_kg" | "notes">;

export type PetContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  /** `null` only when the lookup failed (users without pets are sent to `/pets/new`). */
  pet: CurrentPet | null;
  /** True when the lookup itself failed (already logged). */
  error: boolean;
};

export type PetChoices = {
  /** Every pet the user belongs to, oldest first. */
  pets: CurrentPet[];
  current: CurrentPet | null;
  error: boolean;
};

const PET_COLUMNS = "id, name, species, breed, weight_kg, notes";

/**
 * Loads the user's pets (RLS returns only pets they belong to) and picks the current one
 * from the `current_pet_id` cookie. Memoized per request: the layout switcher and the page share it.
 */
const loadPets = cache(async () => {
  const supabase = await createClient();
  const cookieStore = await cookies();
  const { data, error } = await supabase.from("pets").select(PET_COLUMNS).order("created_at");
  if (error) {
    console.error("Failed to load pets", error);
    return { supabase, pets: [] as CurrentPet[], current: null, error: true };
  }
  const current = selectCurrentPet(data, cookieStore.get(CURRENT_PET_COOKIE)?.value);
  return { supabase, pets: data, current, error: false };
});

/**
 * Requires a session and loads the current pet: the one in the `current_pet_id` cookie when
 * the user is still a member of it, otherwise their first pet. Users without any pet are
 * redirected to create one. Must be called from a component inside <Suspense>.
 */
export async function getCurrentPet(): Promise<PetContext> {
  const { supabase, current, error } = await loadPets();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/login");

  if (error) return { supabase, pet: null, error: true };
  if (!current) redirect("/pets/new");
  return { supabase, pet: current, error: false };
}

/** The user's pets and the current one, without redirecting (for the layout's pet switcher). */
export async function getPetChoices(): Promise<PetChoices> {
  const { pets, current, error } = await loadPets();
  return { pets, current, error };
}

/** Remembers the selected pet. Only from a Server Function; callers must check membership first. */
export async function setCurrentPetCookie(petId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(CURRENT_PET_COOKIE, petId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CURRENT_PET_COOKIE_MAX_AGE,
  });
}
