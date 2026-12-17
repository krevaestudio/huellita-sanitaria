import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { parseSignupMode } from "@/lib/auth/invite-token";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { AuthLink } from "../iniciar-sesion/next-param";
import { SignupGate } from "./signup-gate";
import { errorSummary } from "@/lib/security/log";

// The mode is request data (read at request time), so it streams in behind Suspense.
async function SignupContent() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_signup_mode");
  if (error) console.error("Failed to read signup mode", errorSummary(error));
  return <SignupGate mode={parseSignupMode(data)} />;
}

export default function SignupPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 text-foreground shadow-sm">
        <Image src="/ico.png" alt="" width={88} height={88} className="mx-auto mb-4 rounded-2xl" priority />
        <h1 className="text-center text-2xl font-semibold">{t.appName}</h1>
        <p className="mt-1 mb-6 text-center text-sm text-muted">{t.auth.signupSubtitle}</p>
        <h2 className="sr-only">{t.auth.signupTitle}</h2>
        <Suspense fallback={null}>
          <SignupContent />
        </Suspense>
        <p className="mt-6 text-center text-sm text-muted">
          {t.auth.haveAccount}{" "}
          <AuthLink href="/iniciar-sesion" className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
            {t.auth.loginLink}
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
