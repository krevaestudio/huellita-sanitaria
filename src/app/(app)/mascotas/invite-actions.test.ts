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
const called = () => rpc.mock.calls.map(([fn]) => fn);

describe("createInvite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    savedName = null;
    rpc.mockImplementation(async (fn: string) => ({ data: fn === "get_my_name" ? savedName : fn === "create_pet_invite" ? "token" : null, error: null }));
  });

  it("creates no link without a name, and says where to add it", async () => {
    expect(await createInvite(PET)).toEqual({ ok: false, error: t.pets.members.inviteNeedsName });
    expect(called()).toEqual(["get_my_name"]);
  });

  it("creates the link when the account has a name", async () => {
    savedName = "Andrés";
    expect(await createInvite(PET)).toMatchObject({ ok: true, expiresAt: EXPIRES });
    expect(called()).toEqual(["get_my_name", "create_pet_invite"]);
  });
});
