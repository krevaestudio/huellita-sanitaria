import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getMyName } from "@/lib/account/name-server";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { t } from "@/lib/i18n";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";
import { pageClass } from "../styles";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { MfaSection } from "./mfa-section";
import { NameForm } from "./name-form";
import { PasswordForm } from "./password-form";

const a = t.account;
const linkClass = "inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline";

export default function AccountPage() {
  return (
    <section className={pageClass}>
      <PageHeader title={a.title} />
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
      {/* Two columns on desktop: name and password on the left, the rest on the right. */}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-6">
          <Section title={a.nameTitle} description={a.nameDescription}>
            <NameForm name={name} />
          </Section>
          <Section title={a.passwordTitle} description={a.passwordDescription}>
            <PasswordForm />
          </Section>
        </div>
        <div className="min-w-0 space-y-6">
          <Section title={a.mfaTitle} description={a.mfaDescription}>
            {error ? <p role="alert" className="text-sm text-danger">{a.mfaErrors.failed}</p> : <MfaSection factorId={factorId} />}
          </Section>
          <Section title={a.organizationsTitle} description={a.organizationsDescription}>
            <Link href="/organizaciones" className={linkClass}>
              {a.organizationsLink}
            </Link>
          </Section>
          {isAdmin && (
            <Section title={a.adminTitle}>
              <div className="flex flex-col">
                <Link href="/administracion/donaciones" className={linkClass}>
                  {a.adminDonations}
                </Link>
                <Link href="/administracion/organizaciones" className={linkClass}>
                  {a.adminOrganizations}
                </Link>
              </div>
            </Section>
          )}
        </div>
      </div>
    </>
  );
}
