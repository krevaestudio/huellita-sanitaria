import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { adoptionPath } from "@/lib/organizations/adoptions";
import { inviteErrorKey, isInviteToken } from "@/lib/pets/invites";
import { speciesLabel } from "@/lib/pets/species";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";
import { primaryButtonClass, secondaryButtonClass } from "../../(app)/styles";
import { AcceptAdoptionForm } from "./accept-form";

const a = t.adoption;

/** Public page (see PUBLIC_PATHS in the proxy): signed-out adopters sign in or sign up and come back here. */
export default function AdoptionPage({ params }: PageProps<"/adopcion/[token]">) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 text-foreground shadow-sm">
        <Image src="/ico.png" alt="" width={88} height={88} className="mx-auto mb-4 rounded-2xl" priority />
        <h1 className="mb-4 text-center text-2xl font-semibold">{a.title}</h1>
        <Suspense fallback={<p className="text-center text-muted">{t.dashboard.loading}</p>}>
          <Adoption params={params} />
        </Suspense>
      </div>
    </main>
  );
}

function InviteError({ message }: { message: string }) {
  return (
    <p role="alert" className="text-center text-danger">
      {message}
    </p>
  );
}

/** RLS shows the invite only to the pet's owner. */
async function isAcceptedBy(supabase: Awaited<ReturnType<typeof createClient>>, token: string, userId: string) {
  const { data, error } = await supabase
    .from("pet_invites")
    .select("id")
    .eq("token", token)
    .eq("accepted_by", userId)
    .maybeSingle();
  if (error) console.error("Failed to check an accepted adoption", errorSummary(error));
  return data !== null;
}

async function Adoption({ params }: Pick<PageProps<"/adopcion/[token]">, "params">) {
  const { token } = await params;
  if (!isInviteToken(token)) return <InviteError message={a.errors.notFound} />;

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();

  if (!claims?.claims) {
    const next = encodeURIComponent(adoptionPath(token));
    return (
      <div className="flex flex-col gap-4">
        <p className="text-center text-sm text-muted">{a.signedOutBody}</p>
        <Link href={`/iniciar-sesion?next=${next}`} className={`${primaryButtonClass} min-h-11`}>
          {t.invite.signIn}
        </Link>
        <Link href={`/crear-cuenta?next=${next}`} className={`${secondaryButtonClass} min-h-11`}>
          {t.invite.signUp}
        </Link>
      </div>
    );
  }

  // Accepting needs the second factor: ask for the code first.
  await requireMfaSatisfied(supabase, adoptionPath(token));

  const { data: invite, error } = await supabase.rpc("get_adoption_invite", { p_token: token }).maybeSingle();
  if (error || !invite) {
    const key = inviteErrorKey(error?.message);
    // Opened again after accepting, maybe because the answer never arrived: lead to the pet.
    if (key === "used" && (await isAcceptedBy(supabase, token, claims.claims.sub))) {
      return (
        <div className="flex flex-col gap-4 text-sm">
          <p className="text-center text-base">{a.alreadyYours}</p>
          <AcceptAdoptionForm token={token} accepted />
        </div>
      );
    }
    if (key === "failed") console.error("Failed to load adoption invite", errorSummary(error));
    return <InviteError message={a.errors[key]} />;
  }

  const organization = invite.organization_name;
  return (
    <div className="flex flex-col gap-4 text-sm">
      <p className="text-base break-words">
        {fill(a.body, { organization, name: invite.pet_name, species: speciesLabel(invite.species, t.pets.species) })}
      </p>
      <div className="space-y-2">
        <h2 className="font-semibold">{a.termsTitle}</h2>
        <ul className="list-disc space-y-2 pl-5 break-words text-muted">
          <li>{fill(a.termsTransfer, { name: invite.pet_name })}</li>
          <li>{fill(a.termsAccess, { organization })}</li>
          <li>{a.termsEnd}</li>
        </ul>
      </div>
      <AcceptAdoptionForm token={token} />
    </div>
  );
}
