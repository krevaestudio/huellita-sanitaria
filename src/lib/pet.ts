import { redirect } from "next/navigation";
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

/**
 * Requires a session and loads the first pet the user can see (multi-pet
 * selection comes later). Users without any pet are redirected to create one.
 * Must be called from a component inside <Suspense>.
 */
export async function getCurrentPet(): Promise<PetContext> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/login");

  const { data: pet, error } = await supabase
    .from("pets")
    .select("id, name, species, breed, weight_kg, notes")
    .order("created_at")
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Failed to load pet", error);
    return { supabase, pet: null, error: true };
  }
  if (!pet) redirect("/pets/new");
  return { supabase, pet, error: false };
}
