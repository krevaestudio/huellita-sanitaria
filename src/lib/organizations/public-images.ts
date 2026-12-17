// Images of a public page (banner, animal photos). Each lives in a public bucket as
// `<owner id>/<random uuid>.jpg`: the browser always saves them as JPEG (see toJpeg).

/** Object name of a new image of this owner: an organization, or an animal. */
export function imagePath(ownerId: string, fileId: string): string {
  return `${ownerId}/${fileId}.jpg`;
}

export function isImagePath(ownerId: string, path: string): boolean {
  return path.startsWith(`${ownerId}/`) && /^[0-9a-f-]{36}\.jpg$/.test(path.slice(ownerId.length + 1));
}

/** Paths of the files in an owner's folder that are not the image in use. */
export function unusedImages(ownerId: string, fileNames: string[], current: string | null): string[] {
  return fileNames.map((name) => `${ownerId}/${name}`).filter((path) => path !== current);
}

export function publicImageUrl(supabaseUrl: string, bucket: string, path: string): string {
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${bucket}/${path}`;
}

/** Size of an image whose longest side is at most `max`, with its own shape. Never enlarges it. */
export function fitInside(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
