"use client";

import { useActionState } from "react";
import { t } from "@/lib/i18n";
import { inputClass, labelClass, primaryButtonClass } from "../../(app)/styles";
import { NextField } from "../next-param";
import { verifyMfaChallenge, type MfaChallengeState } from "./actions";

const initialState: MfaChallengeState = { error: null };

export function MfaForm() {
  const [state, formAction, pending] = useActionState(verifyMfaChallenge, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <NextField />
      <label className={labelClass}>
        {t.auth.mfaCode}
        <input
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]*"
          maxLength={7}
          required
          autoFocus
          className={`${inputClass} min-h-11 text-center text-lg tracking-widest`}
        />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${primaryButtonClass} min-h-11`}>
        {pending ? t.auth.mfaSubmitting : t.auth.mfaSubmit}
      </button>
    </form>
  );
}
