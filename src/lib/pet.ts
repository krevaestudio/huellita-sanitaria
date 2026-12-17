import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { CURRENT_PET_COOKIE, CURRENT_PET_COOKIE_MAX_AGE, selectCurrentPet } from "@/lib/pets/current";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { fetchAllRows } from "@/lib/supabase/all-rows";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";
import { errorSummary } from "@/lib/security/log";

export type CurrentPet = Pick<Tables<"pets">, "id" | "name" | "species" | "breed" | "weight_kg" | "notes">;

export type PetContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  /** `null` only when the lookup failed (users without pets are sent to `/mascotas/nueva`). */
  pet: CurrentPet | null;
  /** True when the lookup itself failed (already logged). */
  error: boolean;
};

export type PetChoices = {
  /** Every pet the user belongs to, oldest first. */
  pets: CurrentPet[];
  current: CurrentPet | null;
  error: boolean;
  /** Email of the signed-in account, from the session claims; `null` when unknown. */
  email: string | null;
};

const PET_COLUMNS = "id, name, species, breed, weight_kg, notes" as const;

/**
 * Verified session claims (`null` without a session). Memoized per request so the layout menu
 * and the page share one check.
 */
const loadClaims = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims ?? null;
});

/**
 * Loads the user's pets and picks the current one from the `current_pet_id` cookie. It goes
 * through their memberships: asking `pets` directly would make RLS check every pet of the
 * installation on every page. Memoized per request: the layout pet menu and the page share it.
 */
const loadPets = cache(async () => {
  const supabase = await createClient();
  const [cookieStore, claims] = await Promise.all([cookies(), loadClaims()]);
  if (!claims) return { supabase, pets: [] as CurrentPet[], current: null, error: false };

  const { data, error } = await fetchAllRows((from, to) =>
    supabase
      .from("pet_members")
      // `created_at` is selected because the API only sorts by embedded columns that it returns.
      .select(`pets!inner(${PET_COLUMNS}, created_at)`, { count: "exact" })
      .eq("user_id", claims.sub)
      .order("pets(created_at)")
      .order("pet_id")
      .range(from, to),
  );
  if (error) {
    console.error("Failed to load pets", errorSummary(error));
    return { supabase, pets: [] as CurrentPet[], current: null, error: true };
  }
  const pets = data.map((membership) => membership.pets);
  const current = selectCurrentPet(pets, cookieStore.get(CURRENT_PET_COOKIE)?.value);
  return { supabase, pets, current, error: false };
});

/**
 * Requires a session and loads the current pet: the one in the `current_pet_id` cookie when
 * the user is still a member of it, otherwise their first pet. Users without any pet are
 * redirected to create one. Must be called from a component inside <Suspense>.
 */
export async function getCurrentPet(): Promise<PetContext> {
  const { supabase, current, error } = await loadPets();
  if (!(await loadClaims())) redirect("/iniciar-sesion");

  if (error) return { supabase, pet: null, error: true };
  if (!current) {
    // No visible pet may also mean the second factor is still pending (RLS hides them at aal1).
    await requireMfaSatisfied(supabase, "/");
    redirect("/mascotas/nueva");
  }
  return { supabase, pet: current, error: false };
}

/** The user's pets, the current one and the account email, without redirecting (for the layout pet menu). */
export async function getPetChoices(): Promise<PetChoices> {
  const [{ pets, current, error }, claims] = await Promise.all([loadPets(), loadClaims()]);
  const email = typeof claims?.email === "string" && claims.email !== "" ? claims.email : null;
  return { pets, current, error, email };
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
