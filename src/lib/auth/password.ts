// Matches the defaults in supabase/config.jsonc (`minimum_password_length` = 10 and
// `password_requirements` = "lower_upper_letters_digits"), so users see the rule before Supabase
// rejects the password. Self-hosted projects should keep both in sync.
export const MIN_PASSWORD_LENGTH = 10;

export type NewPasswordError = "missingFields" | "passwordTooShort" | "passwordTooWeak" | "passwordMismatch";

// Supabase Auth checks these ASCII character classes only (`password_requirements`).
const REQUIRED_CHARACTER_CLASSES = [/[a-z]/, /[A-Z]/, /[0-9]/];

/** The rules Supabase applies to a new password, plus the repeated entry. Null when it passes. */
export function checkNewPassword(password: string, confirm: string): NewPasswordError | null {
  if (!password || !confirm) return "missingFields";
  if (password.length < MIN_PASSWORD_LENGTH) return "passwordTooShort";
  if (!REQUIRED_CHARACTER_CLASSES.every((re) => re.test(password))) return "passwordTooWeak";
  if (password !== confirm) return "passwordMismatch";
  return null;
}

function field(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === "string" ? value : "";
}

/** New password form (`password`, `confirm_password`). Passwords are kept as typed. */
export function parseNewPassword(data: FormData): { ok: true; value: string } | { ok: false; error: NewPasswordError } {
  const password = field(data, "password");
  const error = checkNewPassword(password, field(data, "confirm_password"));
  return error ? { ok: false, error } : { ok: true, value: password };
}

export type PasswordChange = { current: string; password: string; nonce: string | null };

/** Password change form: current password, new password twice, and the optional email code. */
export function parsePasswordChange(
  data: FormData,
): { ok: true; value: PasswordChange } | { ok: false; error: NewPasswordError | "currentRequired" } {
  const current = field(data, "current_password");
  if (!current) return { ok: false, error: "currentRequired" };
  const parsed = parseNewPassword(data);
  if (!parsed.ok) return parsed;
  const nonce = field(data, "nonce").replace(/\s+/g, "");
  return { ok: true, value: { current, password: parsed.value, nonce: nonce || null } };
}
