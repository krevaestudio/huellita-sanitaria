import { beforeEach, describe, expect, it, vi } from "vitest";
import { t } from "@/lib/i18n";

const PET = "11111111-1111-4111-8111-111111111111";
const TOKEN = "a".repeat(64);
const rpc = vi.fn();
const list = vi.fn();
const remove = vi.fn();
const from = vi.fn(() => ({ list, remove }));
const setCurrentPetCookie = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
vi.mock("@/lib/pet", () => ({ setCurrentPetCookie }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc, storage: { from } }) }));

const { acceptAdoption } = await import("./actions");

describe("acceptAdoption", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    rpc.mockResolvedValue({ data: PET, error: null });
    list.mockResolvedValue({ data: [{ name: "a.jpg" }, { name: "b.jpg" }], error: null });
    remove.mockResolvedValue({ error: null });
  });

  it("deletes the public photo of the adopted animal", async () => {
    await expect(acceptAdoption(TOKEN)).rejects.toThrow("redirect:/");
    expect(from).toHaveBeenCalledWith("animal-photos");
    expect(list).toHaveBeenCalledExactlyOnceWith(PET);
    expect(remove).toHaveBeenCalledExactlyOnceWith([`${PET}/a.jpg`, `${PET}/b.jpg`]);
    expect(setCurrentPetCookie).toHaveBeenCalledWith(PET);
  });

  it("tries again when the photo cannot be deleted", async () => {
    remove.mockResolvedValueOnce({ error: { message: "unavailable" } });
    await expect(acceptAdoption(TOKEN)).rejects.toThrow("redirect:/");
    expect(remove).toHaveBeenCalledTimes(2);
    expect(console.error).not.toHaveBeenCalled();
  });

  it("completes the adoption even if the photo cannot be deleted", async () => {
    list.mockResolvedValue({ data: null, error: { message: "unavailable" } });
    await expect(acceptAdoption(TOKEN)).rejects.toThrow("redirect:/");
    expect(setCurrentPetCookie).toHaveBeenCalledWith(PET);
    expect(console.error).toHaveBeenCalledOnce();
  });

  it("deletes nothing when the adoption fails", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "invite_used" } });
    expect(await acceptAdoption(TOKEN)).toEqual({ error: t.adoption.errors.used });
    expect(list).not.toHaveBeenCalled();
  });
});
