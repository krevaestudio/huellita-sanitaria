"use client";

import { t } from "@/lib/i18n";
import { MAX_PHOTO_BYTES, MAX_PHOTO_SIDE, PHOTO_BUCKET } from "@/lib/organizations/public-animals";
import { fitInside } from "@/lib/organizations/public-images";
import { ImageUploadForm } from "../../../image-upload-form";
import { setAnimalPhoto } from "../../public-page-actions";

const text = t.pets.publicPage.photo;

export function PhotoForm({ petId }: { petId: string }) {
  return (
    <ImageUploadForm
      bucket={PHOTO_BUCKET}
      ownerId={petId}
      layout={(width, height) => fitInside(width, height, MAX_PHOTO_SIDE)}
      maxBytes={MAX_PHOTO_BYTES}
      loadCurrent={async (supabase) => {
        const { data, error } = await supabase.from("pet_listings").select("photo_path").eq("pet_id", petId).maybeSingle();
        return { path: data?.photo_path ?? null, error };
      }}
      save={(path) => setAnimalPhoto(petId, path)}
      hint={text.hint}
      text={text}
    />
  );
}
