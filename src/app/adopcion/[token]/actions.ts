"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { t } from "@/lib/i18n";
import { setCurrentPetCookie } from "@/lib/pet";
import { inviteErrorKey, isInviteToken } from "@/lib/pets/invites";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";

export type AcceptAdoptionState = { error: string | null };

const errors = t.adoption.errors;

/** Moves the animal to the caller's account, makes it the current pet and goes to the dashboard. */
export async function acceptAdoption(token: string): Promise<AcceptAdoptionState> {
  if (!isInviteToken(token)) return { error: errors.notFound };

  const supabase = await createClient();
  const { data: petId, error } = await supabase.rpc("accept_adoption", { p_token: token });
  if (error || !petId) {
    const key = inviteErrorKey(error?.message);
    if (key === "failed") console.error("Failed to accept adoption", errorSummary(error));
    return { error: errors[key] };
  }

  await setCurrentPetCookie(petId);
  revalidatePath("/", "layout");
  redirect("/");
}
