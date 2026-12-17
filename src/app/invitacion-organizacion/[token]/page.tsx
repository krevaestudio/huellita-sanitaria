import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { t } from "@/lib/i18n";
import { organizationInvitePath, parseOrganizationToken } from "@/lib/organizations/team";
import { createClient } from "@/lib/supabase/server";
import { primaryButtonClass, secondaryButtonClass } from "../../(app)/styles";
import { AcceptOrganizationInviteForm } from "./accept-form";

const i = t.organizationInvite;

/** Public page (see PUBLIC_PATHS in the proxy): signed-out invitees sign in or sign up and come back here. */
export default function OrganizationInvitePage({ params }: PageProps<"/invitacion-organizacion/[token]">) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 text-foreground shadow-sm">
        <Image src="/ico.png" alt="" width={88} height={88} className="mx-auto mb-4 rounded-2xl" priority />
        <h1 className="mb-4 text-center text-2xl font-semibold">{i.title}</h1>
        <Suspense fallback={<p className="text-center text-muted">{t.dashboard.loading}</p>}>
          <Invite params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function Invite({ params }: Pick<PageProps<"/invitacion-organizacion/[token]">, "params">) {
  const { token: raw } = await params;
  const token = parseOrganizationToken(raw);
  if (!token) {
    return (
      <p role="alert" className="text-center text-danger">
        {i.errors.notFound}
      </p>
    );
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();

  if (!claims?.claims) {
    const next = encodeURIComponent(organizationInvitePath(token));
    return (
      <div className="flex flex-col gap-4">
        <p className="text-center text-sm text-muted">{i.signedOutBody}</p>
        <Link href={`/iniciar-sesion?next=${next}`} className={`${primaryButtonClass} min-h-11`}>
          {i.signIn}
        </Link>
        <Link href={`/crear-cuenta?next=${next}`} className={`${secondaryButtonClass} min-h-11`}>
          {i.signUp}
        </Link>
      </div>
    );
  }

  // Accepting needs the second factor: ask for the code first.
  await requireMfaSatisfied(supabase, organizationInvitePath(token));

  return (
    <div className="flex flex-col gap-4">
      <p className="text-center text-sm text-muted">{i.body}</p>
      <AcceptOrganizationInviteForm token={token} />
    </div>
  );
}
