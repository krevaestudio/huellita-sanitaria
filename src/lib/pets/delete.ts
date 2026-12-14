/** Supabase Storage returns at most this many entries per list call. */
export const FOLDER_PAGE_SIZE = 1000;

type FolderEntry = { id: string | null; name: string };
type FolderPage<E> = { data: FolderEntry[] | null; error: E | null };

/**
 * Every file path in the pet's storage folder, following pages until a short one.
 * Folder placeholders (no id) are skipped: uploads live directly under `<petId>/`.
 */
export async function listFolderPaths<E>(
  petId: string,
  list: (offset: number) => Promise<FolderPage<E>>,
): Promise<{ paths: string[]; error: E | null }> {
  const paths: string[] = [];
  for (let offset = 0; ; offset += FOLDER_PAGE_SIZE) {
    const { data, error } = await list(offset);
    if (error) return { paths: [], error };
    const page = data ?? [];
    for (const entry of page) if (entry.id) paths.push(`${petId}/${entry.name}`);
    if (page.length < FOLDER_PAGE_SIZE) return { paths, error: null };
  }
}
