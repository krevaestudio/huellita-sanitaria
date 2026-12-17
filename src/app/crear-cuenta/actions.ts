"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { confirmRedirectUrl } from "@/lib/auth/confirm";
import { inviteTokenFromNext, isSignupRequiresInvite } from "@/lib/auth/invite-token";
import { safeNextPath } from "@/lib/auth/next-path";
import { isExistingAccountError, MIN_PASSWORD_LENGTH, parseSignup } from "@/lib/auth/signup";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { inviteOrigin } from "@/lib/pets/invites";
import { createClient } from "@/lib/supabase/server";
import { errorSummary } from "@/lib/security/log";

export type SignupState = { error: string | null; checkEmailFor: string | null };

const errors = t.auth.signupErrors;

export async function signUp(_prev: SignupState, formData: FormData): Promise<SignupState> {
  const parsed = parseSignup(formData);
  if (!parsed.ok) {
    return { error: fill(errors[parsed.error], { min: MIN_PASSWORD_LENGTH }), checkEmailFor: null };
  }

  // In invite-only mode the auth hook allows the signup only with a valid invite token.
  const inviteToken = inviteTokenFromNext(formData.get("next"));
  // The confirmation email links back to /autenticacion/confirmar on this site, then to `next`.
  // Prefer the configured site URL: request headers can be spoofed.
  const origin = inviteOrigin(process.env.NEXT_PUBLIC_SITE_URL, await headers());
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    ...parsed.value,
    options: {
      ...(origin ? { emailRedirectTo: confirmRedirectUrl(origin, formData.get("next")) } : {}),
      ...(inviteToken ? { data: { invite_token: inviteToken } } : {}),
    },
  });
  if (error) {
    if (isSignupRequiresInvite(error)) return { error: errors.inviteRequired, checkEmailFor: null };
    if (error.code === "weak_password") return { error: errors.weakPassword, checkEmailFor: null };
    // Same answer as a new signup: the form must not reveal which emails already have an account.
    if (isExistingAccountError(error)) return { error: null, checkEmailFor: parsed.value.email };
    console.error("Sign up failed", errorSummary(error));
    return { error: errors.failed, checkEmailFor: null };
  }

  // No session means the project requires email confirmation before signing in.
  if (!data.session) return { error: null, checkEmailFor: parsed.value.email };

  // Only same-origin relative paths: never an open redirect.
  redirect(safeNextPath(formData.get("next")));
}
