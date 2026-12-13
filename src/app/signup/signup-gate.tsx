"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { inviteTokenFromNext, type SignupMode } from "@/lib/auth/invite-token";
import { t } from "@/lib/i18n";
import { signUp, type SignupState } from "./actions";
import { CheckEmailNotice, SignupForm } from "./signup-form";

const initialState: SignupState = { error: null, checkEmailFor: null };

/**
 * Shows the signup form, or an "invite only" notice when signup needs an invite and the page
 * was not opened from an invite link. Only a convenience: the auth hook enforces the mode.
 *
 * The action state lives here, not in the form: the first signup switches the effective mode
 * to invite_only, and the page re-render after the action must still show "check your email".
 */
export function SignupGate({ mode }: { mode: SignupMode }) {
  const hasInvite = inviteTokenFromNext(useSearchParams().get("next")) !== null;
  const [state, formAction, pending] = useActionState(signUp, initialState);

  if (state.checkEmailFor) return <CheckEmailNotice email={state.checkEmailFor} />;

  if (mode === "invite_only" && !hasInvite) {
    return (
      <div role="status" className="space-y-2 text-center">
        <h2 className="text-lg font-semibold text-foreground">{t.auth.inviteOnlyTitle}</h2>
        <p className="text-sm text-muted">{t.auth.inviteOnly}</p>
      </div>
    );
  }
  return <SignupForm state={state} formAction={formAction} pending={pending} />;
}
