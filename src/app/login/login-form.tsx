"use client";

import { useActionState } from "react";
import { t } from "@/lib/i18n";
import { inputClass, labelClass, primaryButtonClass } from "../(app)/styles";
import { signIn, type LoginState } from "./actions";
import { NextField } from "./next-param";
import { PasswordField } from "./password-field";

const initialState: LoginState = { error: null };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <NextField />
      <label className={labelClass}>
        {t.auth.email}
        <input name="email" type="email" autoComplete="email" required className={inputClass} />
      </label>
      <PasswordField id="login-password" name="password" label={t.auth.password} autoComplete="current-password" />
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${primaryButtonClass} min-h-11`}>
        {pending ? t.auth.submitting : t.auth.submit}
      </button>
    </form>
  );
}
