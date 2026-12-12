// Matches the defaults in supabase/config.jsonc (`minimum_password_length` = 10 and
// `password_requirements` = "lower_upper_letters_digits"), so users see the rule before Supabase
// rejects the password. Self-hosted projects should keep both in sync.
export const MIN_PASSWORD_LENGTH = 10;

export type SignupInput = { email: string; password: string };
export type SignupError =
  | "missingFields"
  | "invalidEmail"
  | "passwordTooShort"
  | "passwordTooWeak"
  | "passwordMismatch";

// Supabase Auth checks these ASCII character classes only.
const REQUIRED_CHARACTER_CLASSES = [/[a-z]/, /[A-Z]/, /[0-9]/];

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
  if (!REQUIRED_CHARACTER_CLASSES.every((re) => re.test(password))) return { ok: false, error: "passwordTooWeak" };
  if (password !== confirm) return { ok: false, error: "passwordMismatch" };
  return { ok: true, value: { email, password } };
}

/**
 * Supabase reports an already registered email with these codes (only when email confirmations are
 * off; with confirmations on it answers like a new signup). The signup action treats them like a
 * successful signup so the form does not reveal which emails have an account.
 */
export function isExistingAccountError(error: { code?: string }): boolean {
  return error.code === "user_already_exists" || error.code === "email_exists";
}
