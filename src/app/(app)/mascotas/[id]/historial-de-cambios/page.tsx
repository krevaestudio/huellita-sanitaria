import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { describeActivity, formatActivityTime } from "@/lib/activity/describe";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { isUuid } from "@/lib/documents/metadata";
import { t } from "@/lib/i18n";
import { intlLocale } from "@/lib/i18n/intl";
import { TIME_ZONE } from "@/lib/medications/dates";
import { fill } from "@/lib/medications/text";
import { createClient } from "@/lib/supabase/server";
import { errorSummary } from "@/lib/security/log";
import { backLinkClass } from "../../../styles";

const a = t.activity;
// Newest first; older entries stay in the database.
const ACTIVITY_LIMIT = 200;

export default function ActivityPage({ params }: PageProps<"/mascotas/[id]/historial-de-cambios">) {
  return (
    <section className="space-y-4">
      <Suspense fallback={<p className="text-muted">{a.loading}</p>}>
        <Activity params={params} />
      </Suspense>
    </section>
  );
}

async function Activity({ params }: Pick<PageProps<"/mascotas/[id]/historial-de-cambios">, "params">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/iniciar-sesion");

  // RLS returns only pets the user is a member of.
  const { data: pet, error: petError } = await supabase.from("pets").select("id, name").eq("id", id).maybeSingle();
  if (petError) console.error("Failed to load pet", id, errorSummary(petError));
  if (!petError && !pet) {
    // The second factor may still be pending (RLS hides pets at aal1).
    await requireMfaSatisfied(supabase, `/mascotas/${id}/historial-de-cambios`);
    notFound();
  }

  const back = (
    <Link href={`/mascotas/${id}/editar`} className={backLinkClass}>
      ← {a.back}
    </Link>
  );

  const { data: isOwner, error: ownerError } = await supabase.rpc("is_pet_owner", { target_pet: id });
  if (ownerError) console.error("Failed to check pet owner", id, errorSummary(ownerError));
  if (petError || ownerError) {
    return (
      <>
        {back}
        <p role="alert" className="text-danger">
          {a.loadError}
        </p>
      </>
    );
  }
  if (!isOwner) {
    return (
      <>
        {back}
        <p className="rounded-xl border border-border bg-surface p-4 text-muted">{a.ownerOnly}</p>
      </>
    );
  }

  // RLS also limits the log to the pet's owner.
  const { data: entries, error } = await supabase
    .from("activity_log")
    .select("id, actor_id, actor_name, action, entity_type, entity_label, created_at")
    .eq("pet_id", id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(ACTIVITY_LIMIT);
  if (error) console.error("Failed to load activity", id, errorSummary(error));

  return (
    <>
      {back}
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-foreground">{a.title}</h1>
        <p className="text-muted">{pet?.name}</p>
        <p className="text-sm text-muted">{a.description}</p>
      </header>
      {error || !entries ? (
        <p role="alert" className="text-danger">
          {a.loadError}
        </p>
      ) : entries.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-4 text-muted">{a.empty}</p>
      ) : (
        <>
          <ol className="divide-y divide-border rounded-xl border border-border bg-surface">
            {entries.map((entry) => (
              <li key={entry.id} className="space-y-0.5 px-4 py-3">
                <p className="break-words text-foreground">{describeActivity(entry, a, claims.claims.sub)}</p>
                <p className="text-sm text-muted">
                  <time dateTime={entry.created_at}>{formatActivityTime(entry.created_at, intlLocale, TIME_ZONE)}</time>
                </p>
              </li>
            ))}
          </ol>
          {entries.length === ACTIVITY_LIMIT && (
            <p className="text-sm text-muted">{fill(a.limitNote, { count: ACTIVITY_LIMIT })}</p>
          )}
        </>
      )}
    </>
  );
}
