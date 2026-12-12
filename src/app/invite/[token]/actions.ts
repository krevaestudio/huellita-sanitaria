"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { t } from "@/lib/i18n";
import { setCurrentPetCookie } from "@/lib/pet";
import { inviteErrorKey, isInviteToken } from "@/lib/pets/invites";
import { createClient } from "@/lib/supabase/server";
import { errorSummary } from "@/lib/security/log";

export type AcceptInviteState = { error: string | null };

const errors = t.invite.errors;

/** Joins the invite's pet, makes it the current pet and goes to the dashboard. */
export async function acceptInvite(token: string): Promise<AcceptInviteState> {
  if (!isInviteToken(token)) return { error: errors.notFound };

  const supabase = await createClient();
  const { data: petId, error } = await supabase.rpc("accept_pet_invite", { p_token: token });
  if (error || !petId) {
    const key = inviteErrorKey(error?.message);
    if (key === "failed") console.error("Failed to accept invite", errorSummary(error));
    return { error: errors[key] };
  }

  await setCurrentPetCookie(petId);
  revalidatePath("/", "layout");
  redirect("/");
}
