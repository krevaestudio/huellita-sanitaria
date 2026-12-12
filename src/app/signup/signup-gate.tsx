"use client";

import { useSearchParams } from "next/navigation";
import { inviteTokenFromNext, type SignupMode } from "@/lib/auth/invite-token";
import { t } from "@/lib/i18n";
import { SignupForm } from "./signup-form";

/**
 * Shows the signup form, or an "invite only" notice when signup needs an invite and the page
 * was not opened from an invite link. Only a convenience: the auth hook enforces the mode.
 */
export function SignupGate({ mode }: { mode: SignupMode }) {
  const hasInvite = inviteTokenFromNext(useSearchParams().get("next")) !== null;

  if (mode === "invite_only" && !hasInvite) {
    return (
      <div role="status" className="space-y-2 text-center">
        <h2 className="text-lg font-semibold text-foreground">{t.auth.inviteOnlyTitle}</h2>
        <p className="text-sm text-muted">{t.auth.inviteOnly}</p>
      </div>
    );
  }
  return <SignupForm />;
}
