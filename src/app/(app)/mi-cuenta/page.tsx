import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getMyName } from "@/lib/account/name-server";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { t } from "@/lib/i18n";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";
import { MfaSection } from "./mfa-section";
import { NameForm } from "./name-form";
import { PasswordForm } from "./password-form";

const a = t.account;
const sectionClass = "space-y-3 rounded-xl border border-border bg-surface p-4";

export default function AccountPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold text-foreground">{a.title}</h1>
      <Suspense fallback={<p className="text-muted">{t.dashboard.loading}</p>}>
        <Account />
      </Suspense>
    </section>
  );
}

async function Account() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/iniciar-sesion");
  await requireMfaSatisfied(supabase, "/mi-cuenta");

  const name = await getMyName(supabase);
  const { data: factors, error } = await supabase.auth.mfa.listFactors();
  if (error) console.error("Listing MFA factors failed", errorSummary(error));
  // `totp` lists verified factors only.
  const factorId = factors?.totp[0]?.id ?? null;
  const email = typeof claims.claims.email === "string" ? claims.claims.email : "";
  const { data: isAdmin, error: adminError } = await supabase.rpc("is_platform_admin");
  if (adminError) console.error("Platform admin check failed", errorSummary(adminError));

  return (
    <>
      <p className="text-sm text-muted">
        {a.email}: <span className="text-foreground">{email}</span>
      </p>
      <div className={sectionClass}>
        <h2 className="text-lg font-semibold text-foreground">{a.nameTitle}</h2>
        <p className="text-sm text-muted">{a.nameDescription}</p>
        <NameForm name={name} />
      </div>
      <div className={sectionClass}>
        <h2 className="text-lg font-semibold text-foreground">{a.passwordTitle}</h2>
        <p className="text-sm text-muted">{a.passwordDescription}</p>
        <PasswordForm />
      </div>
      <div className={sectionClass}>
        <h2 className="text-lg font-semibold text-foreground">{a.mfaTitle}</h2>
        <p className="text-sm text-muted">{a.mfaDescription}</p>
        {error ? <p role="alert" className="text-sm text-danger">{a.mfaErrors.failed}</p> : <MfaSection factorId={factorId} />}
      </div>
      {isAdmin && (
        <div className={sectionClass}>
          <h2 className="text-lg font-semibold text-foreground">{a.adminTitle}</h2>
          <Link href="/administracion/donaciones" className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
            {a.adminDonations}
          </Link>
        </div>
      )}
    </>
  );
}
