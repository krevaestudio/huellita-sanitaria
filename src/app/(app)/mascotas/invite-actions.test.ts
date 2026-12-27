import { beforeEach, describe, expect, it, vi } from "vitest";
import { t } from "@/lib/i18n";

const PET = "11111111-1111-4111-8111-111111111111";
const EXPIRES = "2027-01-02T00:00:00Z";
const rpc = vi.fn();
let savedName: string | null = null;

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ host: "localhost:3000" }) }));
vi.mock("@/lib/pet", () => ({ setCurrentPetCookie: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    rpc,
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { expires_at: EXPIRES }, error: null }) }) }) }),
  }),
}));

const { createInvite } = await import("./actions");
const names = t.account.nameErrors;
const called = () => rpc.mock.calls.map(([fn]) => fn);

describe("createInvite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    savedName = null;
    rpc.mockImplementation(async (fn: string) => ({ data: fn === "get_my_name" ? savedName : fn === "create_pet_invite" ? "token" : null, error: null }));
  });

  it("saves the owner's name, then creates the link", async () => {
    expect(await createInvite(PET, "Andrés")).toMatchObject({ ok: true, expiresAt: EXPIRES });
    expect(rpc).toHaveBeenCalledWith("set_my_name", { p_name: "Andrés" });
    expect(called()).toEqual(["set_my_name", "create_pet_invite"]);
  });

  it("creates no link without a name", async () => {
    expect(await createInvite(PET)).toEqual({ ok: false, error: names.missing });
    expect(await createInvite(PET, "")).toEqual({ ok: false, error: names.missing });
    expect(called()).not.toContain("create_pet_invite");
  });

  it("creates it directly when the account already has a name", async () => {
    savedName = "Andrés";
    expect(await createInvite(PET)).toMatchObject({ ok: true });
    expect(called()).toEqual(["get_my_name", "create_pet_invite"]);
  });

  it("reports a name that could not be saved", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "unavailable" } });
    expect(await createInvite(PET, "Andrés")).toEqual({ ok: false, error: names.failed });
    expect(called()).toEqual(["set_my_name"]);
  });
});
