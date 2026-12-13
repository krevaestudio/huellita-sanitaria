import { t } from "@/lib/i18n";
import { signOut } from "../../actions";
import { AuthCard } from "../auth-card";
import { MfaForm } from "./mfa-form";

/** Second step of sign-in for accounts with two-step verification (the proxy requires a session). */
export default function MfaChallengePage() {
  return (
    <AuthCard title={t.auth.mfaTitle} subtitle={t.auth.mfaSubtitle}>
      <MfaForm />
      <p className="mt-6 text-center text-xs text-muted">{t.auth.mfaHelp}</p>
      <form action={signOut} className="mt-2 text-center">
        <button type="submit" className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
          {t.auth.signOut}
        </button>
      </form>
    </AuthCard>
  );
}
