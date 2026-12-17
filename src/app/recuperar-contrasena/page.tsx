import Link from "next/link";
import { t } from "@/lib/i18n";
import { AuthCard } from "../iniciar-sesion/auth-card";
import { ForgotForm } from "./forgot-form";
import { LinkExpiredNotice } from "./link-notice";

export default function ForgotPasswordPage() {
  return (
    <AuthCard title={t.auth.forgotTitle} subtitle={t.auth.forgotSubtitle}>
      <LinkExpiredNotice />
      <ForgotForm />
      <p className="mt-6 text-center text-sm">
        <Link href="/iniciar-sesion" className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
          {t.auth.loginLink}
        </Link>
      </p>
    </AuthCard>
  );
}
