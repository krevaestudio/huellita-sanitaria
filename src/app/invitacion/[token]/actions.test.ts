import { beforeEach, describe, expect, it, vi } from "vitest";
import { t } from "@/lib/i18n";

const TOKEN = "a".repeat(64);
const rpc = vi.fn();
let savedName: string | null = null;

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
vi.mock("@/lib/pet", () => ({ setCurrentPetCookie: vi.fn() }));
vi.mock("@/lib/pets/invites", async (original) => ({ ...(await original<object>()), isInviteToken: (v: unknown) => v === TOKEN }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }));

const { acceptInvite } = await import("./actions");
const initial = { error: null, name: "" };
const names = t.account.nameErrors;

function form(name?: string) {
  const data = new FormData();
  if (name !== undefined) data.set("name", name);
  return data;
}
const called = () => rpc.mock.calls.map(([fn]) => fn);

describe("acceptInvite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    savedName = null;
    rpc.mockImplementation(async (fn: string) => ({ data: fn === "get_my_name" ? savedName : fn === "accept_pet_invite" ? "pet" : null, error: null }));
  });

  it("saves the name typed in the form, then accepts", async () => {
    await expect(acceptInvite(TOKEN, initial, form(" Ana "))).rejects.toThrow("redirect:/");
    expect(rpc).toHaveBeenCalledWith("set_my_name", { p_name: "Ana" });
    expect(called()).toEqual(["set_my_name", "accept_pet_invite"]);
  });

  it("does not accept without a name", async () => {
    expect(await acceptInvite(TOKEN, initial, form(" "))).toEqual({ error: names.missing, name: " " });
    expect(await acceptInvite(TOKEN, initial, form())).toEqual({ error: names.missing, name: "" });
    expect(called()).not.toContain("accept_pet_invite");
  });

  it("accepts without asking when the account already has a name", async () => {
    savedName = "Ana";
    await expect(acceptInvite(TOKEN, initial, form())).rejects.toThrow("redirect:/");
    expect(called()).toEqual(["get_my_name", "accept_pet_invite"]);
  });

  it("keeps the typed name when the invite fails", async () => {
    rpc.mockImplementation(async (fn: string) =>
      fn === "accept_pet_invite" ? { data: null, error: { message: "invite_used" } } : { data: null, error: null });
    expect(await acceptInvite(TOKEN, initial, form("Ana"))).toEqual({ error: t.invite.errors.used, name: "Ana" });
  });
});
