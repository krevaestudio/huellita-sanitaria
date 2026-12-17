"use client";

import { useTransition, type FormEvent } from "react";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import {
  BANNER_BUCKET,
  BANNER_HEIGHT,
  BANNER_WIDTH,
  bannerCrop,
  bannerPath,
  unusedBanners,
} from "@/lib/organizations/profile";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/client";
import { MessageText, useTransientMessage } from "../../../medicacion/use-transient-message";
import { inputClass, labelClass, primaryButtonClass } from "../../../styles";
import { setBanner } from "../../actions";

const b = t.organizations.profile.banner;
const uploadFailed = t.organizations.errors.bannerFailed;

/**
 * The image at the size of a banner, as JPEG. Drawing it again also drops its metadata: a phone
 * photo carries the place where it was taken, and the banner is public.
 */
async function toBanner(file: File): Promise<Blob | null> {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return null;
  }
  const canvas = document.createElement("canvas");
  canvas.width = BANNER_WIDTH;
  canvas.height = BANNER_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const crop = bannerCrop(image.width, image.height);
  // JPEG has no transparency: without this, transparent areas turn black.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, BANNER_WIDTH, BANNER_HEIGHT);
  context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, BANNER_WIDTH, BANNER_HEIGHT);
  image.close();
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
}

/**
 * Deletes what interrupted uploads left behind. Without this they would fill the few files an
 * organization can keep, and no new banner could be uploaded. A failure here does not stop the upload.
 */
async function removeUnusedBanners(supabase: ReturnType<typeof createClient>, orgId: string) {
  const bucket = supabase.storage.from(BANNER_BUCKET);
  const [files, profile] = await Promise.all([
    bucket.list(orgId),
    supabase.from("organization_profiles").select("banner_path").eq("organization_id", orgId).maybeSingle(),
  ]);
  let error = files.error ?? profile.error;
  if (files.data && !error) {
    const names = files.data.map((file) => file.name);
    const unused = unusedBanners(orgId, names, profile.data?.banner_path ?? null);
    if (unused.length > 0) ({ error } = await bucket.remove(unused));
  }
  if (error) console.error("Failed to delete unused banners", errorSummary(error));
}

export function BannerForm({ orgId }: { orgId: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useTransientMessage();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get("banner");
    setMessage(null);
    if (!(file instanceof File) || file.name === "") return setMessage({ tone: "error", text: b.required });
    startTransition(async () => {
      try {
        const banner = await toBanner(file);
        if (!banner) return setMessage({ tone: "error", text: b.unreadable });
        const supabase = createClient();
        await removeUnusedBanners(supabase, orgId);
        const path = bannerPath(orgId, crypto.randomUUID());
        const { error } = await supabase.storage
          .from(BANNER_BUCKET)
          .upload(path, banner, { contentType: "image/jpeg", upsert: false });
        if (error) {
          console.error("Banner upload failed", errorSummary(error));
          return setMessage({ tone: "error", text: uploadFailed });
        }
        const result = await setBanner(orgId, path);
        if (!result.ok) return setMessage({ tone: "error", text: result.error });
        form.reset();
        setMessage({ tone: "status", text: b.saved });
      } catch (unexpected) {
        console.error("Unexpected banner error", errorSummary(unexpected));
        setMessage({ tone: "error", text: uploadFailed });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className={labelClass}>
        {b.choose}
        <input
          name="banner"
          type="file"
          required
          disabled={pending}
          accept="image/jpeg,image/png,image/webp"
          aria-describedby="banner-hint"
          className={`${inputClass} file:mr-3 file:rounded-md file:border-0 file:bg-surface-muted file:px-3 file:py-1 file:text-foreground`}
        />
        <span id="banner-hint" className="text-xs font-normal text-muted">
          {fill(b.hint, { width: BANNER_WIDTH, height: BANNER_HEIGHT })}
        </span>
      </label>
      <MessageText message={message} />
      <button type="submit" disabled={pending} aria-busy={pending} className={primaryButtonClass}>
        {pending ? b.uploading : b.upload}
      </button>
    </form>
  );
}
