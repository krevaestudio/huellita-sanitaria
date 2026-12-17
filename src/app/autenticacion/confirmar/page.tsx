import { redirect } from "next/navigation";
import { Suspense } from "react";
import { confirmFailurePath, parseConfirmParams } from "@/lib/auth/confirm";
import { t } from "@/lib/i18n";
import { AuthCard } from "../../iniciar-sesion/auth-card";
import { confirmEmailLink } from "./actions";
import { ConfirmButton } from "./confirm-button";

/**
 * Email link target for sign-up confirmation and password reset (see supabase/templates). Opening
 * it only shows a button: mail scanners and link previews open links too, and the link works once.
 */
export default function ConfirmLinkPage({ searchParams }: PageProps<"/autenticacion/confirmar">) {
  return (
    <AuthCard title={t.auth.confirmLinkTitle} subtitle={t.auth.confirmLinkSubtitle}>
      <Suspense fallback={null}>
        <ConfirmLinkForm searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function ConfirmLinkForm({ searchParams }: Pick<PageProps<"/autenticacion/confirmar">, "searchParams">) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(await searchParams)) {
    if (typeof value === "string") query.set(name, value);
  }
  const params = parseConfirmParams(query);
  if (!params) redirect(confirmFailurePath(query.get("type")));

  return (
    <form action={confirmEmailLink}>
      <input type="hidden" name="token_hash" value={params.tokenHash} />
      <input type="hidden" name="type" value={params.type} />
      <input type="hidden" name="next" value={params.next} />
      <ConfirmButton label={params.type === "recovery" ? t.auth.confirmLinkReset : t.auth.confirmLinkSubmit} />
    </form>
  );
}
