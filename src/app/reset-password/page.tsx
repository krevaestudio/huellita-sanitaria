import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { AuthCard } from "../login/auth-card";
import { ResetForm } from "./reset-form";

/** Opened from the reset email (via /auth/confirm, which signs the user in). */
export default function ResetPasswordPage() {
  return (
    <AuthCard title={t.auth.resetTitle} subtitle={t.auth.resetSubtitle}>
      <Suspense fallback={null}>
        <SignedInResetForm />
      </Suspense>
    </AuthCard>
  );
}

async function SignedInResetForm() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/forgot-password");
  await requireMfaSatisfied(supabase, "/reset-password");
  return <ResetForm />;
}
