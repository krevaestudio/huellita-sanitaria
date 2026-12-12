// Supabase's own minimum is 6; ask for a little more. Projects may enforce stricter rules.
export const MIN_PASSWORD_LENGTH = 8;

export type SignupInput = { email: string; password: string };
export type SignupError = "missingFields" | "invalidEmail" | "passwordTooShort" | "passwordMismatch";

export function parseSignup(data: FormData): { ok: true; value: SignupInput } | { ok: false; error: SignupError } {
  const field = (key: string) => {
    const value = data.get(key);
    return typeof value === "string" ? value : "";
  };
  const email = field("email").trim();
  // Passwords are kept as typed: leading or trailing spaces are part of them.
  const password = field("password");
  const confirm = field("confirm_password");

  if (!email || !password || !confirm) return { ok: false, error: "missingFields" };
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) return { ok: false, error: "invalidEmail" };
  if (password.length < MIN_PASSWORD_LENGTH) return { ok: false, error: "passwordTooShort" };
  if (password !== confirm) return { ok: false, error: "passwordMismatch" };
  return { ok: true, value: { email, password } };
}
