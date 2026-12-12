import Image from "next/image";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { AuthLink } from "../login/next-param";
import { SignupForm } from "./signup-form";

export default function SignupPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 text-foreground shadow-sm">
        <Image src="/ico.png" alt="" width={88} height={88} className="mx-auto mb-4 rounded-2xl" priority />
        <h1 className="text-center text-2xl font-semibold">{t.appName}</h1>
        <p className="mt-1 mb-6 text-center text-sm text-muted">{t.auth.signupSubtitle}</p>
        <h2 className="sr-only">{t.auth.signupTitle}</h2>
        <SignupForm />
        <p className="mt-6 text-center text-sm text-muted">
          {t.auth.haveAccount}{" "}
          <AuthLink href="/login" className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
            {t.auth.loginLink}
          </AuthLink>
        </p>
        <p className="mt-2 text-center text-xs">
          <Link href="/about" className="inline-flex min-h-11 items-center text-muted hover:text-foreground hover:underline">
            {t.about.link}
          </Link>
        </p>
      </div>
    </main>
  );
}
