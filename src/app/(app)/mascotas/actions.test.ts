import { beforeEach, describe, expect, it, vi } from "vitest";
import { t } from "@/lib/i18n";

const PET = "11111111-1111-4111-8111-111111111111";
const list = vi.fn();
const remove = vi.fn();
const listPhotos = vi.fn();
const removePhotos = vi.fn();
const deletePetRow = vi.fn();
const deleteDocuments = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
vi.mock("@/lib/pet", () => ({ setCurrentPetCookie: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    rpc: async () => ({ data: true, error: null }),
    storage: {
      from: (bucket: string) => (bucket === "animal-photos" ? { list: listPhotos, remove: removePhotos } : { list, remove }),
    },
    from: (table: string) => ({
      delete: () => ({
        eq: () => ({ select: () => (table === "documents" ? deleteDocuments() : { maybeSingle: deletePetRow }) }),
      }),
    }),
  }),
}));

const { deletePet } = await import("./actions");
const { errors } = t.pets.members;
const failure = { data: null, error: { message: "unavailable" } };

describe("deletePet", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    listPhotos.mockResolvedValue({ data: [{ id: "2", name: "photo.jpg" }], error: null });
    removePhotos.mockResolvedValue({ error: null });
    list.mockResolvedValue({ data: [{ id: "1", name: "a.pdf" }], error: null });
    deleteDocuments.mockResolvedValue({ data: [{ storage_path: `${PET}/a.pdf` }], error: null });
    remove.mockResolvedValue({ error: null });
    deletePetRow.mockResolvedValue({ data: { id: PET }, error: null });
  });

  it("goes back to the dashboard when everything is deleted", async () => {
    await expect(deletePet(PET)).rejects.toThrow("redirect:/");
    expect(remove).toHaveBeenCalledExactlyOnceWith([`${PET}/a.pdf`]);
    expect(removePhotos).toHaveBeenCalledExactlyOnceWith([`${PET}/photo.jpg`]);
  });

  it("deletes a pet without photos", async () => {
    listPhotos.mockResolvedValue({ data: [], error: null });
    await expect(deletePet(PET)).rejects.toThrow("redirect:/");
    expect(removePhotos).not.toHaveBeenCalled();
  });

  it("keeps the pet while its photo cannot be deleted, so it can be tried again", async () => {
    listPhotos.mockResolvedValue(failure);
    expect(await deletePet(PET)).toEqual({ ok: false, error: errors.deleteIncomplete });
    listPhotos.mockResolvedValue({ data: [{ id: "2", name: "photo.jpg" }], error: null });
    removePhotos.mockResolvedValue({ error: { message: "unavailable" } });
    expect(await deletePet(PET)).toEqual({ ok: false, error: errors.deleteIncomplete });
    expect(deletePetRow).not.toHaveBeenCalled();
  });

  it("keeps the general error when it fails before deleting anything", async () => {
    list.mockResolvedValue(failure);
    expect(await deletePet(PET)).toEqual({ ok: false, error: errors.failed });
    expect(deletePetRow).not.toHaveBeenCalled();
  });

  it("says part of the data is gone when it fails after deleting the records", async () => {
    remove.mockResolvedValueOnce({ error: { message: "unavailable" } });
    expect(await deletePet(PET)).toEqual({ ok: false, error: errors.deleteIncomplete });
    deletePetRow.mockResolvedValueOnce(failure);
    expect(await deletePet(PET)).toEqual({ ok: false, error: errors.deleteIncomplete });
    expect(errors.deleteIncomplete).toBeTruthy();
  });
});
