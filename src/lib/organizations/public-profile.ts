import { cache } from "react";
import { isSlug } from "@/lib/organizations/profile";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";

export type PublicProfile = {
  name: string;
  description: string | null;
  whatsapp: string | null;
  instagram: string | null;
  address: string | null;
  donation_link: string | null;
  banner_path: string | null;
};

/**
 * The published page at this address, `null` when there is none, or `"error"`. The database
 * function decides what is public (0025). Cached per request: the page and its metadata share it.
 */
export const loadPublicProfile = cache(async (slug: string): Promise<PublicProfile | null | "error"> => {
  if (!isSlug(slug)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_organization_profile", { p_slug: slug });
  if (error) {
    console.error("Failed to load a public profile", errorSummary(error));
    return "error";
  }
  return data[0] ?? null;
});
