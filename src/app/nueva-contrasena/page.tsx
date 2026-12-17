import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { AuthCard } from "../iniciar-sesion/auth-card";
import { ResetForm } from "./reset-form";

/** Opened from the reset email (via /autenticacion/confirmar, which signs the user in). */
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
  if (!data?.claims) redirect("/recuperar-contrasena");
  await requireMfaSatisfied(supabase, "/nueva-contrasena");
  return <ResetForm />;
}
