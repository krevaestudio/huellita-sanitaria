"use client";

import Link from "next/link";
import { useActionState } from "react";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/password";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { primaryButtonClass } from "../(app)/styles";
import { PasswordField } from "../iniciar-sesion/password-field";
import { resetPassword, type ResetPasswordState } from "./actions";

const initialState: ResetPasswordState = { error: null, done: false };

export function ResetForm() {
  const [state, formAction, pending] = useActionState(resetPassword, initialState);

  if (state.done) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="text-sm text-foreground">
          {t.auth.resetDone}
        </p>
        <Link href="/" className={`${primaryButtonClass} min-h-11`}>
          {t.auth.resetDoneLink}
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <PasswordField
        id="reset-password"
        name="password"
        label={t.auth.newPassword}
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
        hint={fill(t.auth.passwordHint, { min: MIN_PASSWORD_LENGTH })}
      />
      <PasswordField
        id="reset-confirm-password"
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
        {pending ? t.auth.resetSubmitting : t.auth.resetSubmit}
      </button>
    </form>
  );
}
