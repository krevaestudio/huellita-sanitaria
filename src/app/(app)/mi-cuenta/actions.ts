"use server";

import { revalidatePath } from "next/cache";
import { saveMyName } from "@/lib/account/name-server";
import { mfaErrorKey, passwordChangeErrorKey } from "@/lib/auth/account-errors";
import { parseTotpCode } from "@/lib/auth/mfa";
import { MIN_PASSWORD_LENGTH, parsePasswordChange } from "@/lib/auth/password";
import { isUuid } from "@/lib/documents/metadata";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";

const a = t.account;

export type NameState = { saved: boolean; error: string | null; name: string };

/** Saves the name shown to the people the user shares a pet with. `name` refills the form. */
export async function saveName(_prev: NameState, formData: FormData): Promise<NameState> {
  const typed = formData.get("name");
  const name = typeof typed === "string" ? typed : "";
  const error = await saveMyName(await createClient(), name);
  if (error) return { saved: false, error: a.nameErrors[error], name };
  revalidatePath("/", "layout");
  return { saved: true, error: null, name: name.trim() };
}

export type PasswordChangeState = { status: "idle" | "codeSent" | "saved"; error: string | null };

/**
 * Changes the password. Supabase checks the current one (`require_current_password`) and, for a
 * session older than 24 h (`secure_password_change`), asks for a code it emails to the user: the
 * form then shows the code field and is submitted again with it. A failed attempt uses up the
 * code (Supabase checks it before the current password), so the field is hidden again.
 */
export async function changePassword(prev: PasswordChangeState, formData: FormData): Promise<PasswordChangeState> {
  const parsed = parsePasswordChange(formData);
  if (!parsed.ok) {
    return { status: prev.status === "codeSent" ? "codeSent" : "idle", error: fill(a.passwordErrors[parsed.error], { min: MIN_PASSWORD_LENGTH }) };
  }
  const { current, password, nonce } = parsed.value;

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password,
    current_password: current,
    ...(nonce ? { nonce } : {}),
  });
  if (!error) return { status: "saved", error: null };

  const key = passwordChangeErrorKey(error.code);
  if (key === "needsCode" && !nonce) {
    const { error: sendError } = await supabase.auth.reauthenticate();
    if (!sendError) return { status: "codeSent", error: null };
    const sendKey = passwordChangeErrorKey(sendError.code);
    if (sendKey === "failed") console.error("Reauthentication email failed", errorSummary(sendError));
    return { status: "idle", error: a.passwordErrors[sendKey === "needsCode" ? "failed" : sendKey] };
  }
  if (key === "failed") console.error("Password change failed", errorSummary(error));
  // Any failed attempt uses up the emailed code, so the next try asks for a new one.
  return { status: "idle", error: a.passwordErrors[key === "needsCode" ? "invalidCode" : key] };
}

export type MfaResult = { ok: true } | { ok: false; error: string };
export type EnrollResult = { ok: true; factorId: string; qrCode: string; secret: string } | { ok: false; error: string };

/**
 * Starts turning on two-step verification: creates an unverified TOTP factor and returns its QR
 * code and secret. Leftover unverified factors (an abandoned setup) are removed first.
 */
export async function startMfaEnrollment(): Promise<EnrollResult> {
  const supabase = await createClient();
  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) {
    console.error("Listing MFA factors failed", errorSummary(listError));
    return { ok: false, error: a.mfaErrors.failed };
  }
  for (const factor of factors.all) {
    if (factor.status !== "unverified") continue;
    const { error } = await supabase.auth.mfa.unenroll({ factorId: factor.id });
    if (error) console.error("Removing an unverified MFA factor failed", errorSummary(error));
  }

  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", issuer: t.appName });
  if (error) {
    const key = mfaErrorKey(error.code);
    if (key === "failed") console.error("MFA enrollment failed", errorSummary(error));
    return { ok: false, error: a.mfaErrors[key] };
  }
  return { ok: true, factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

/** Finishes turning it on: the first code verifies the factor and upgrades this session to aal2. */
export async function confirmMfaEnrollment(factorId: string, rawCode: string): Promise<MfaResult> {
  const code = parseTotpCode(rawCode);
  if (!code) return { ok: false, error: a.mfaErrors.invalidFormat };
  if (!isUuid(factorId)) return { ok: false, error: a.mfaErrors.failed };

  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) {
    const key = mfaErrorKey(error.code);
    if (key === "failed") console.error("MFA enrollment verification failed", errorSummary(error));
    return { ok: false, error: a.mfaErrors[key] };
  }
  revalidatePath("/mi-cuenta");
  return { ok: true };
}

/** Abandons a setup in progress (an unverified factor). */
export async function cancelMfaEnrollment(factorId: string): Promise<MfaResult> {
  if (!isUuid(factorId)) return { ok: false, error: a.mfaErrors.failed };
  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) {
    console.error("Cancelling MFA enrollment failed", errorSummary(error));
    return { ok: false, error: a.mfaErrors.failed };
  }
  return { ok: true };
}

/** Turns two-step verification off. Supabase only allows it from an aal2 session. */
export async function disableMfa(factorId: string): Promise<MfaResult> {
  if (!isUuid(factorId)) return { ok: false, error: a.mfaErrors.failed };
  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) {
    const key = mfaErrorKey(error.code);
    if (key === "failed") console.error("Turning off MFA failed", errorSummary(error));
    return { ok: false, error: a.mfaErrors[key] };
  }
  revalidatePath("/mi-cuenta");
  return { ok: true };
}
