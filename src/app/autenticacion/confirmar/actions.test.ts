import { beforeEach, describe, expect, it, vi } from "vitest";

const verifyOtp = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { verifyOtp } }) }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));

const { confirmEmailLink } = await import("./actions");

function submit(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return confirmEmailLink(data);
}

describe("confirmEmailLink", () => {
  beforeEach(() => {
    verifyOtp.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("verifies the link and continues to next", async () => {
    verifyOtp.mockResolvedValue({ data: { user: {} }, error: null });
    await expect(submit({ token_hash: "abc", type: "email", next: "/invitacion/x" })).rejects.toThrow(
      "redirect:/invitacion/x",
    );
    expect(verifyOtp).toHaveBeenCalledExactlyOnceWith({ type: "email", token_hash: "abc" });
  });

  it("asks for the second factor first", async () => {
    verifyOtp.mockResolvedValue({ data: { user: { factors: [{ status: "verified" }] } }, error: null });
    await expect(submit({ token_hash: "abc", type: "recovery", next: "/nueva-contrasena" })).rejects.toThrow(
      "redirect:/iniciar-sesion/verificacion?next=%2Fnueva-contrasena",
    );
  });

  it("never leaves the site, whatever next says", async () => {
    verifyOtp.mockResolvedValue({ data: { user: {} }, error: null });
    await expect(submit({ token_hash: "abc", type: "email", next: "//evil.example" })).rejects.toThrow(/^redirect:\/$/);
  });

  it("explains a used or incomplete link", async () => {
    verifyOtp.mockResolvedValue({ data: { user: null }, error: { message: "expired" } });
    await expect(submit({ token_hash: "abc", type: "recovery", next: "/" })).rejects.toThrow(
      "redirect:/recuperar-contrasena?link=expired",
    );
    verifyOtp.mockClear();
    await expect(submit({ type: "email" })).rejects.toThrow("redirect:/iniciar-sesion?confirm=failed");
    expect(verifyOtp).not.toHaveBeenCalled();
  });
});
