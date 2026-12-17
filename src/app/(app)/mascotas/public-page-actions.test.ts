import { beforeEach, describe, expect, it, vi } from "vitest";
import { t } from "@/lib/i18n";

const PET = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const PHOTO = `${PET}/33333333-3333-4333-8333-333333333333.jpg`;
const rpc = vi.fn();
const list = vi.fn();
const remove = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ rpc, storage: { from: () => ({ list, remove }) } }),
}));

const { removeAnimalPhoto, saveListing, setAnimalPhoto } = await import("./public-page-actions");
const p = t.pets.publicPage;
const unavailable = { message: "unavailable" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  rpc.mockResolvedValue({ data: null, error: null });
  list.mockResolvedValue({ data: [{ name: "a.jpg" }], error: null });
  remove.mockResolvedValue({ error: null });
});

describe("setAnimalPhoto", () => {
  it("deletes only the photo it replaces", async () => {
    rpc.mockResolvedValue({ data: `${PET}/old.jpg`, error: null });
    expect(await setAnimalPhoto(PET, PHOTO)).toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledExactlyOnceWith("set_pet_photo", { p_pet: PET, p_path: PHOTO });
    expect(remove).toHaveBeenCalledExactlyOnceWith([`${PET}/old.jpg`]);
  });

  it("keeps the new photo when the old file cannot be deleted", async () => {
    rpc.mockResolvedValue({ data: `${PET}/old.jpg`, error: null });
    remove.mockResolvedValue({ error: unavailable });
    expect(await setAnimalPhoto(PET, PHOTO)).toEqual({ ok: true });
  });

  it("rejects the photo of another animal and deletes nothing after an error", async () => {
    expect(await setAnimalPhoto(OTHER, PHOTO)).toEqual({ ok: false, error: p.photo.failed });
    expect(rpc).not.toHaveBeenCalled();
    rpc.mockResolvedValue({ data: null, error: { message: "photo_not_found" } });
    expect(await setAnimalPhoto(PET, PHOTO)).toEqual({ ok: false, error: p.photo.failed });
    expect(remove).not.toHaveBeenCalled();
  });
});

describe("removeAnimalPhoto", () => {
  it("deletes the files and then the reference", async () => {
    expect(await removeAnimalPhoto(PET)).toEqual({ ok: true });
    expect(remove).toHaveBeenCalledExactlyOnceWith([`${PET}/a.jpg`]);
    expect(rpc).toHaveBeenCalledExactlyOnceWith("set_pet_photo", { p_pet: PET, p_path: null });
  });

  it("says so and keeps the reference, to try again, when a file cannot be deleted", async () => {
    remove.mockResolvedValue({ error: unavailable });
    expect(await removeAnimalPhoto(PET)).toEqual({ ok: false, error: p.photo.removeFailed });
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("saveListing", () => {
  it("explains that the organization is not approved", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "organization_not_approved" } });
    expect(await saveListing(PET, new FormData())).toEqual({ ok: false, error: p.notApproved });
  });

  it("does not send a text that is too long", async () => {
    const data = new FormData();
    data.set("description", "a".repeat(301));
    expect(await saveListing(PET, data)).toEqual({ ok: false, error: p.listingTooLong });
    expect(rpc).not.toHaveBeenCalled();
  });
});
