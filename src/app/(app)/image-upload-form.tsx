"use client";

import { useTransition, type FormEvent, type ReactNode } from "react";
import { t } from "@/lib/i18n";
import { imagePath, unusedImages } from "@/lib/organizations/public-images";
import { isOrganizationStorageError } from "@/lib/organizations/upload-error";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/client";
import { MessageText, useTransientMessage } from "./medicacion/use-transient-message";
import { field, fieldStackClass, hintClass, inputClass, secondaryButtonClass } from "./styles";
import { FormActions } from "./ui/form-actions";

type Supabase = ReturnType<typeof createClient>;
type Size = { width: number; height: number };
/** Size of the saved image, and the part of the original that fills it (all of it by default). */
export type ImageLayout = Size & { crop?: Size & { x: number; y: number } };

type Props = {
  bucket: string;
  /** Folder of the images: the id of the organization or of the animal. */
  ownerId: string;
  layout: (width: number, height: number) => ImageLayout;
  /** File size limit of the bucket. */
  maxBytes: number;
  /** Path of the image in use, read right before the upload: somebody else may have changed it. */
  loadCurrent: (supabase: Supabase) => PromiseLike<{ path: string | null; error: { message?: string } | null }>;
  /** Server action that puts the uploaded file to use. */
  save: (path: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  hint: ReactNode;
  text: { choose: string; required: string; unreadable: string; failed: string; upload: string; uploading: string; saved: string };
};

/**
 * The image as a small JPEG. Drawing it again also drops its metadata: a phone photo carries the
 * place where it was taken, and these images are public. Null when the browser cannot read it.
 */
async function toJpeg(file: File, layout: Props["layout"], maxBytes: number): Promise<Blob | null> {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return null;
  }
  const { width, height, crop = { x: 0, y: 0, width: image.width, height: image.height } } = layout(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  // JPEG has no transparency: without this, transparent areas turn black.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
  image.close();
  let jpeg: Blob | null = null;
  // Only a very detailed image needs the lower qualities to fit.
  for (const quality of [0.85, 0.7, 0.5]) {
    jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!jpeg || jpeg.size <= maxBytes) break;
  }
  return jpeg;
}

/**
 * Deletes what interrupted uploads left behind. Without this they would fill the few files each
 * owner can keep, and no new image could be uploaded. A failure here does not stop the upload.
 */
async function removeUnused(supabase: Supabase, { bucket, ownerId, loadCurrent }: Props) {
  const files = supabase.storage.from(bucket);
  const [listed, current] = await Promise.all([files.list(ownerId), loadCurrent(supabase)]);
  let error: { message?: string } | null = listed.error ?? current.error;
  if (listed.data && !error) {
    const names = listed.data.map((file) => file.name);
    const unused = unusedImages(ownerId, names, current.path);
    if (unused.length > 0) ({ error } = await files.remove(unused));
  }
  if (error) console.error("Failed to delete unused images", errorSummary(error));
}

/** Uploads an image of a public page straight from the browser, at its final size. */
export function ImageUploadForm(props: Props) {
  const { bucket, ownerId, layout, maxBytes, save, hint, text } = props;
  const hintId = `${bucket}-hint`;
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useTransientMessage();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get("image");
    setMessage(null);
    if (!(file instanceof File) || file.name === "") return setMessage({ tone: "error", text: text.required });
    startTransition(async () => {
      try {
        const image = await toJpeg(file, layout, maxBytes);
        if (!image) return setMessage({ tone: "error", text: text.unreadable });
        const supabase = createClient();
        await removeUnused(supabase, props);
        const path = imagePath(ownerId, crypto.randomUUID());
        const { error } = await supabase.storage
          .from(bucket)
          .upload(path, image, { contentType: "image/jpeg", upsert: false });
        if (error) {
          console.error("Image upload failed", errorSummary(error));
          const full = isOrganizationStorageError(error);
          return setMessage({ tone: "error", text: full ? t.documents.errors.organizationStorageFull : text.failed });
        }
        const result = await save(path);
        if (!result.ok) return setMessage({ tone: "error", text: result.error });
        form.reset();
        setMessage({ tone: "status", text: text.saved });
      } catch (unexpected) {
        console.error("Unexpected image error", errorSummary(unexpected));
        setMessage({ tone: "error", text: text.failed });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className={`${fieldStackClass} max-w-xl`}>
      <label className={field("full")}>
        {text.choose}
        <input
          name="image"
          type="file"
          required
          disabled={pending}
          accept="image/jpeg,image/png,image/webp"
          aria-describedby={hintId}
          className={`${inputClass} file:mr-3 file:rounded-md file:border-0 file:bg-surface-muted file:px-3 file:py-1 file:text-foreground`}
        />
        <span id={hintId} className={hintClass}>
          {hint}
        </span>
      </label>
      <MessageText message={message} />
      <FormActions>
        <button type="submit" disabled={pending} aria-busy={pending} className={`${secondaryButtonClass} min-h-11 w-full sm:w-auto`}>
          {pending ? text.uploading : text.upload}
        </button>
      </FormActions>
    </form>
  );
}
