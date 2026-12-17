"use client";

import { MIN_PASSWORD_LENGTH } from "@/lib/auth/signup";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { inputClass, labelClass, primaryButtonClass } from "../(app)/styles";
import { AuthLink, NextField } from "../iniciar-sesion/next-param";
import { PasswordField } from "../iniciar-sesion/password-field";
import { resetOnHide } from "../reset-on-hide";
import type { SignupState } from "./actions";

export function CheckEmailNotice({ email }: { email: string }) {
  return (
    <div role="status" className="space-y-2 text-center">
      <h2 className="text-lg font-semibold text-foreground">{t.auth.checkEmailTitle}</h2>
      <p className="text-sm text-muted">{fill(t.auth.checkEmail, { email })}</p>
      {/* Keeps `next` (e.g. an invite link) so the invitee lands back on it after signing in. */}
      <AuthLink href="/iniciar-sesion" className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
        {t.auth.loginLink}
      </AuthLink>
    </div>
  );
}

type SignupFormProps = {
  state: SignupState;
  formAction: (formData: FormData) => void;
  pending: boolean;
};

export function SignupForm({ state, formAction, pending }: SignupFormProps) {
  return (
    <form
      action={formAction}
      // The page stays mounted (hidden) after navigating away: clear typed passwords then.
      ref={resetOnHide}
      className="flex flex-col gap-4"
    >
      <NextField />
      <label className={labelClass}>
        {t.auth.email}
        <input name="email" type="email" autoComplete="email" required className={inputClass} />
      </label>
      <PasswordField
        id="signup-password"
        name="password"
        label={t.auth.password}
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
        hint={fill(t.auth.passwordHint, { min: MIN_PASSWORD_LENGTH })}
      />
      <PasswordField
        id="signup-confirm-password"
        name="confirm_password"
        label={t.auth.confirmPassword}
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
      />
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${primaryButtonClass} min-h-11`}>
        {pending ? t.auth.signupSubmitting : t.auth.signupSubmit}
      </button>
    </form>
  );
}
