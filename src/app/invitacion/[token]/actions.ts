"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMyName } from "@/lib/account/name-server";
import { t } from "@/lib/i18n";
import { setCurrentPetCookie } from "@/lib/pet";
import { inviteErrorKey, isInviteToken } from "@/lib/pets/invites";
import { createClient } from "@/lib/supabase/server";
import { errorSummary } from "@/lib/security/log";

export type AcceptInviteState = { error: string | null; name: string };

const errors = t.invite.errors;

/**
 * Joins the invite's pet, makes it the current pet and goes to the dashboard. The form sends `name`
 * when the account has none yet; `name` in the state refills it after an error.
 */
export async function acceptInvite(token: string, _prev: AcceptInviteState, formData: FormData): Promise<AcceptInviteState> {
  const typed = formData.get("name");
  const name = typeof typed === "string" ? typed : "";
  if (!isInviteToken(token)) return { error: errors.notFound, name };

  const supabase = await createClient();
  const nameError = await requireMyName(supabase, typed);
  if (nameError) return { error: t.account.nameErrors[nameError], name };

  const { data: petId, error } = await supabase.rpc("accept_pet_invite", { p_token: token });
  if (error || !petId) {
    const key = inviteErrorKey(error?.message);
    if (key === "failed") console.error("Failed to accept invite", errorSummary(error));
    return { error: errors[key], name };
  }

  await setCurrentPetCookie(petId);
  revalidatePath("/", "layout");
  redirect("/");
}
