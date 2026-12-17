"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isUuid } from "@/lib/documents/metadata";
import { t } from "@/lib/i18n";
import { parseOrganizationToken } from "@/lib/organizations/team";
import { inviteErrorKey } from "@/lib/pets/invites";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";

export type AcceptOrganizationInviteState = { error: string | null };

const errors = t.organizationInvite.errors;

/** Joins the invite's organization with the invited role and opens it. */
export async function acceptOrganizationInvite(token: string): Promise<AcceptOrganizationInviteState> {
  if (!parseOrganizationToken(token)) return { error: errors.notFound };

  const supabase = await createClient();
  const { data: organizationId, error } = await supabase.rpc("accept_organization_invite", { p_token: token });
  if (error || !organizationId || !isUuid(organizationId)) {
    const key = inviteErrorKey(error?.message);
    if (key === "failed") console.error("Failed to accept organization invite", errorSummary(error));
    return { error: errors[key] };
  }

  revalidatePath("/", "layout");
  redirect(`/organizaciones/${organizationId}`);
}
