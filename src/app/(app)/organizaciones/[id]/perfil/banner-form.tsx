"use client";

import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { BANNER_BUCKET, BANNER_HEIGHT, BANNER_WIDTH, MAX_BANNER_BYTES, bannerCrop } from "@/lib/organizations/profile";
import { ImageUploadForm } from "../../../image-upload-form";
import { setBanner } from "../../actions";

const b = t.organizations.profile.banner;

export function BannerForm({ orgId }: { orgId: string }) {
  return (
    <ImageUploadForm
      bucket={BANNER_BUCKET}
      ownerId={orgId}
      layout={(width, height) => ({ width: BANNER_WIDTH, height: BANNER_HEIGHT, crop: bannerCrop(width, height) })}
      maxBytes={MAX_BANNER_BYTES}
      loadCurrent={async (supabase) => {
        const { data, error } = await supabase
          .from("organization_profiles")
          .select("banner_path")
          .eq("organization_id", orgId)
          .maybeSingle();
        return { path: data?.banner_path ?? null, error };
      }}
      save={(path) => setBanner(orgId, path)}
      hint={fill(b.hint, { width: BANNER_WIDTH, height: BANNER_HEIGHT })}
      text={{ ...b, failed: t.organizations.errors.bannerFailed }}
    />
  );
}
