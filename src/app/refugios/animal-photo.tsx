import Image from "next/image";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { PHOTO_BUCKET } from "@/lib/organizations/public-animals";
import { publicImageUrl } from "@/lib/organizations/public-images";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { SpeciesIcon } from "../(app)/pet-avatar";

type Props = { animal: { name: string; species: string }; path: string | null; className?: string };

/** The animal's photo, or the icon of its species. Loaded only when it gets near the screen. */
export function AnimalPhoto({ animal, path, className = "" }: Props) {
  return (
    <div className={`relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-surface-muted text-muted ${className}`}>
      {path ? (
        <Image
          src={publicImageUrl(getSupabaseEnv().url, PHOTO_BUCKET, path)}
          alt={fill(t.shelterPage.animals.photo, { name: animal.name })}
          fill
          // Already saved at its final size, and served by Storage.
          unoptimized
          className="object-cover"
        />
      ) : (
        <SpeciesIcon species={animal.species} size={72} />
      )}
    </div>
  );
}
