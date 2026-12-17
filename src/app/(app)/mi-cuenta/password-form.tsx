"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/password";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { PasswordField } from "../../iniciar-sesion/password-field";
import { inputClass, labelClass, primaryButtonClass } from "../styles";
import { changePassword, type PasswordChangeState } from "./actions";

const a = t.account;
const initialState: PasswordChangeState = { status: "idle", error: null };

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(changePassword, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  // Clear the typed passwords once saved.
  useEffect(() => {
    if (state.status === "saved") formRef.current?.reset();
  }, [state]);

  // Submitted by hand instead of `action={formAction}`: React resets the fields after a form
  // action, which would make the user retype every password after an error or when the emailed
  // code is asked for.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  }

  return (
    <form ref={formRef} onSubmit={submit} className="flex flex-col gap-4">
      <PasswordField id="current-password" name="current_password" label={a.currentPassword} autoComplete="current-password" />
      <PasswordField
        id="new-password"
        name="password"
        label={a.newPassword}
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
        hint={fill(t.auth.passwordHint, { min: MIN_PASSWORD_LENGTH })}
      />
      <PasswordField
        id="confirm-new-password"
        name="confirm_password"
        label={a.confirmPassword}
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
      />
      {state.status === "codeSent" && (
        <>
          <p role="status" className="text-sm text-foreground">
            {a.codeSent}
          </p>
          <label className={labelClass}>
            {a.code}
            <input
              name="nonce"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              className={`${inputClass} min-h-11 tracking-widest`}
            />
          </label>
        </>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      {state.status === "saved" && (
        <p role="status" className="text-sm text-foreground">
          {a.passwordSaved}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${primaryButtonClass} min-h-11 self-start`}>
        {pending ? a.passwordSubmitting : a.passwordSubmit}
      </button>
    </form>
  );
}
