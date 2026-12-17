import Image from "next/image";
import { BANNER_HEIGHT, BANNER_WIDTH, DEFAULT_BANNER, bannerUrl } from "@/lib/organizations/profile";
import { getSupabaseEnv } from "@/lib/supabase/env";

export function bannerSource(path: string | null): string {
  return path ? bannerUrl(getSupabaseEnv().url, path) : DEFAULT_BANNER;
}

/** The organization's banner, or the default one. Decorative: the name is always next to it. */
export function OrganizationBanner({ path, className }: { path: string | null; className: string }) {
  return (
    <Image
      src={bannerSource(path)}
      alt=""
      width={BANNER_WIDTH}
      height={BANNER_HEIGHT}
      // Already saved at its final size, and uploaded ones are served by Storage.
      unoptimized
      priority
      className={`bg-surface-muted object-cover ${className}`}
    />
  );
}
