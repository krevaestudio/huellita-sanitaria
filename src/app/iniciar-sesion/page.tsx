import Image from "next/image";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { ConfirmNotice } from "./confirm-notice";
import { AuthLink } from "./next-param";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 text-foreground shadow-sm">
        <Image src="/ico.png" alt="" width={88} height={88} className="mx-auto mb-4 rounded-2xl" priority />
        <h1 className="text-center text-2xl font-semibold">{t.appName}</h1>
        <p className="mt-1 mb-6 text-center text-sm text-muted">{t.auth.loginSubtitle}</p>
        <h2 className="sr-only">{t.auth.loginTitle}</h2>
        <ConfirmNotice />
        <LoginForm />
        <p className="mt-2 text-center text-sm">
          <Link href="/recuperar-contrasena" className="inline-flex min-h-11 items-center text-muted hover:text-foreground hover:underline">
            {t.auth.forgotLink}
          </Link>
        </p>
        <p className="mt-6 text-center text-sm text-muted">
          {t.auth.noAccount}{" "}
          <AuthLink href="/crear-cuenta" className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
            {t.auth.signupLink}
          </AuthLink>
        </p>
        <p className="mt-2 text-center text-xs">
          <Link href="/acerca-de" className="inline-flex min-h-11 items-center text-muted hover:text-foreground hover:underline">
            {t.about.link}
          </Link>
        </p>
      </div>
    </main>
  );
}
