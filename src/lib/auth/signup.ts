import { checkNewPassword } from "./password";

export { MIN_PASSWORD_LENGTH } from "./password";

/** Loose shape check only; Supabase validates the address itself. */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+$/.test(email);
}

export type SignupInput = { email: string; password: string };
export type SignupError =
  | "missingFields"
  | "invalidEmail"
  | "passwordTooShort"
  | "passwordTooWeak"
  | "passwordMismatch";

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
  if (!isValidEmail(email)) return { ok: false, error: "invalidEmail" };
  const error = checkNewPassword(password, confirm);
  return error ? { ok: false, error } : { ok: true, value: { email, password } };
}

/**
 * Supabase reports an already registered email with these codes (only when email confirmations are
 * off; with confirmations on it answers like a new signup). The signup action treats them like a
 * successful signup so the form does not reveal which emails have an account.
 */
export function isExistingAccountError(error: { code?: string }): boolean {
  return error.code === "user_already_exists" || error.code === "email_exists";
}
