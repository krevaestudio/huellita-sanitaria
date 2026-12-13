"use client";

import { useActionState } from "react";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { inputClass, labelClass, primaryButtonClass } from "../(app)/styles";
import { requestPasswordReset, type ForgotPasswordState } from "./actions";

const initialState: ForgotPasswordState = { error: null, sentTo: null };

export function ForgotForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, initialState);

  if (state.sentTo) {
    return (
      <p role="status" className="text-sm text-foreground">
        {fill(t.auth.forgotSent, { email: state.sentTo })}
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className={labelClass}>
        {t.auth.email}
        <input name="email" type="email" autoComplete="email" required className={inputClass} />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${primaryButtonClass} min-h-11`}>
        {pending ? t.auth.forgotSubmitting : t.auth.forgotSubmit}
      </button>
    </form>
  );
}
