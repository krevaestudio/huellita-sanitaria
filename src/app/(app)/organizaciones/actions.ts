"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isUuid } from "@/lib/documents/metadata";
import { t } from "@/lib/i18n";
import { organizationErrorKey } from "@/lib/organizations/errors";
import { BANNER_BUCKET, parseProfileInput } from "@/lib/organizations/profile";
import { isImagePath } from "@/lib/organizations/public-images";
import {
  organizationInviteUrl,
  parseDonationLinkInput,
  parseOrganizationName,
  parseOrganizationRole,
} from "@/lib/organizations/team";
import { inviteOrigin } from "@/lib/pets/invites";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "../medicacion/actions";

const errors = t.organizations.errors;

export type OrganizationActionResult = { ok: true } | { ok: false; error: string };
export type OrganizationInviteResult = { ok: true; url: string; expiresAt: string | null } | { ok: false; error: string };

function failure(context: string, error: { message?: string } | null): { ok: false; error: string } {
  const key = organizationErrorKey(error?.message);
  if (key === "failed") console.error(context, errorSummary(error));
  return { ok: false, error: errors[key] };
}

function revalidateOrganization(id: string) {
  revalidatePath(`/organizaciones/${id}`);
  revalidatePath(`/organizaciones/${id}/perfil`);
  revalidatePath("/organizaciones");
}

/** Creates a pending organization with the caller as its admin, then opens it. */
export async function createOrganization(formData: FormData): Promise<ActionResult> {
  const name = parseOrganizationName(formData.get("name"));
  if (!name.ok) return { ok: false, error: errors[name.error] };
  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("create_organization", { p_name: name.value });
  if (error || !id) return failure("Failed to create organization", error);
  revalidatePath("/organizaciones");
  return { ok: true, redirectTo: `/organizaciones/${id}` };
}

/** Admin changes a member's role (the RPC checks admin rights and the last-admin guard). */
export async function setMemberRole(orgId: string, userId: string, role: string): Promise<OrganizationActionResult> {
  const parsed = parseOrganizationRole(role);
  if (!isUuid(orgId) || !isUuid(userId)) return { ok: false, error: errors.failed };
  if (!parsed.ok) return { ok: false, error: errors[parsed.error] };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_organization_member_role", { p_org: orgId, p_user: userId, p_role: parsed.value });
  if (error) return failure("Failed to change member role", error);
  revalidateOrganization(orgId);
  return { ok: true };
}

export async function removeMember(orgId: string, userId: string): Promise<OrganizationActionResult> {
  if (!isUuid(orgId) || !isUuid(userId)) return { ok: false, error: errors.failed };
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_organization_member", { p_org: orgId, p_user: userId });
  if (error) return failure("Failed to remove member", error);
  revalidateOrganization(orgId);
  return { ok: true };
}

/** The caller leaves the organization and goes back to the list. */
export async function leaveOrganization(orgId: string): Promise<OrganizationActionResult> {
  if (!isUuid(orgId)) return { ok: false, error: errors.failed };
  const supabase = await createClient();
  const { error } = await supabase.rpc("leave_organization", { p_org: orgId });
  if (error) return failure("Failed to leave organization", error);
  revalidatePath("/", "layout");
  redirect("/organizaciones");
}

/** Admin creates a single-use invite link with the chosen role. */
export async function createInvite(orgId: string, role: string): Promise<OrganizationInviteResult> {
  const failed = { ok: false, error: t.organizations.invites.createFailed } as const;
  const parsed = parseOrganizationRole(role);
  if (!isUuid(orgId)) return failed;
  if (!parsed.ok) return { ok: false, error: errors[parsed.error] };

  const origin = inviteOrigin(process.env.NEXT_PUBLIC_SITE_URL, await headers());
  if (!origin) {
    console.error("Cannot build invite URL: NEXT_PUBLIC_SITE_URL is unset and the request has no host header");
    return failed;
  }

  const supabase = await createClient();
  const { data: token, error } = await supabase.rpc("create_organization_invite", { p_org: orgId, p_role: parsed.value });
  if (error || !token) {
    const key = organizationErrorKey(error?.message);
    if (key === "failed") console.error("Failed to create organization invite", orgId, errorSummary(error));
    return key === "failed" ? failed : { ok: false, error: errors[key] };
  }
  // The invite exists from here on: refresh the pending list and hand out the link even if its
  // expiry cannot be read back.
  revalidateOrganization(orgId);
  const { data: invite, error: loadError } = await supabase
    .from("organization_invites")
    .select("expires_at")
    .eq("token", token)
    .maybeSingle();
  if (loadError || !invite) console.error("Failed to load new organization invite", orgId, errorSummary(loadError));
  return { ok: true, url: organizationInviteUrl(origin, token), expiresAt: invite?.expires_at ?? null };
}

export async function revokeInvite(orgId: string, inviteId: string): Promise<OrganizationActionResult> {
  if (!isUuid(orgId) || !isUuid(inviteId)) return { ok: false, error: errors.failed };
  const supabase = await createClient();
  const { error } = await supabase.rpc("revoke_organization_invite", { p_invite: inviteId });
  if (error) return failure("Failed to revoke organization invite", error);
  revalidateOrganization(orgId);
  return { ok: true };
}

/** Admin sets or clears the donation link (a URL or a bank alias; blank clears it). */
export async function setDonationLink(orgId: string, formData: FormData): Promise<ActionResult> {
  if (!isUuid(orgId)) return { ok: false, error: errors.failed };
  const parsed = parseDonationLinkInput(formData.get("donation_link"));
  if (!parsed.ok) return { ok: false, error: errors[parsed.error] };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_organization_donation_link", { p_org: orgId, p_link: parsed.value });
  if (error) return failure("Failed to set donation link", error);
  revalidateOrganization(orgId);
  const d = t.organizations.donation;
  return { ok: true, message: parsed.value ? d.saved : d.cleared };
}

/** The shared copy for an organization that is not approved speaks about animals. */
function profileFailure(context: string, error: { message?: string } | null): { ok: false; error: string } {
  if (organizationErrorKey(error?.message) === "notApproved") return { ok: false, error: t.organizations.profile.notApproved };
  return failure(context, error);
}

/** Admin saves the address and contact data of the public page (blank clears a value). */
export async function saveProfile(orgId: string, formData: FormData): Promise<ActionResult> {
  if (!isUuid(orgId)) return { ok: false, error: errors.failed };
  const parsed = parseProfileInput(formData);
  if (!parsed.ok) return { ok: false, error: errors[parsed.error] };
  const { slug, description, whatsapp, instagram, address } = parsed.value;
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_organization_profile", {
    p_org: orgId,
    p_slug: slug,
    p_description: description,
    p_whatsapp: whatsapp,
    p_instagram: instagram,
    p_address: address,
  });
  if (error) return profileFailure("Failed to save organization profile", error);
  revalidateOrganization(orgId);
  return { ok: true, message: t.organizations.profile.data.saved };
}

export async function setProfilePublished(orgId: string, published: boolean): Promise<OrganizationActionResult> {
  if (!isUuid(orgId)) return { ok: false, error: errors.failed };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_organization_profile_published", { p_org: orgId, p_published: published });
  if (error) return profileFailure("Failed to publish organization profile", error);
  revalidateOrganization(orgId);
  return { ok: true };
}

/**
 * Uses an image the browser already uploaded as the banner (null: back to the default one), then
 * deletes the one it replaces. After an error the new file stays: the database may have saved it
 * even so (a lost answer). The next upload deletes it if nobody uses it.
 */
export async function setBanner(orgId: string, path: string | null): Promise<OrganizationActionResult> {
  if (!isUuid(orgId) || (path !== null && !isImagePath(orgId, path))) return { ok: false, error: errors.bannerFailed };
  const supabase = await createClient();
  const { data: previous, error } = await supabase.rpc("set_organization_banner", { p_org: orgId, p_path: path });
  if (error) return profileFailure("Failed to set organization banner", error);
  if (previous) {
    const { error: removeError } = await supabase.storage.from(BANNER_BUCKET).remove([previous]);
    if (removeError) console.error("Failed to delete an unused banner", orgId, errorSummary(removeError));
  }
  revalidateOrganization(orgId);
  return { ok: true };
}
