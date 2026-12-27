import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { isUuid } from "@/lib/documents/metadata";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { backLinkClass } from "../../../styles";
import { deletePet, leavePet, revokeInvite, updatePet } from "../../actions";
import { PetForm } from "../../pet-form";
import { ConfirmAction } from "./confirm-action";
import { InvitePanel } from "./invite-panel";
import { MemberList, OwnProfile } from "./member-list";
import { PendingInviteList } from "./pending-invite-list";
import { errorSummary } from "@/lib/security/log";

const p = t.pets;
const m = p.members;

export default function EditPetPage({ params }: PageProps<"/mascotas/[id]/editar">) {
  return (
    <section className="space-y-4">
      <Link href="/" className={backLinkClass}>
        ← {p.back}
      </Link>
      <h1 className="text-2xl font-semibold text-foreground">{p.editTitle}</h1>
      <Suspense fallback={<p className="text-muted">{t.dashboard.loading}</p>}>
        <EditPet params={params} />
      </Suspense>
    </section>
  );
}

async function EditPet({ params }: Pick<PageProps<"/mascotas/[id]/editar">, "params">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/iniciar-sesion");

  // RLS returns only pets the user is a member of.
  const { data: pet, error } = await supabase
    .from("pets")
    .select("id, name, species, breed, sex, birth_date, weight_kg, notes")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("Failed to load pet", id, errorSummary(error));
    return (
      <p role="alert" className="text-danger">
        {t.dashboard.loadError}
      </p>
    );
  }
  if (!pet) {
    // The second factor may still be pending (RLS hides pets at aal1).
    await requireMfaSatisfied(supabase, `/mascotas/${id}/editar`);
    return (
      <p role="alert" className="text-danger">
        {p.notFound}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-surface p-4">
        <PetForm action={updatePet.bind(null, pet.id)} defaults={pet} submitLabel={p.save} pendingLabel={p.saving} />
      </div>
      <Members petId={pet.id} userId={claims.claims.sub} supabase={supabase} />
    </div>
  );
}

async function Members({
  petId,
  userId,
  supabase,
}: {
  petId: string;
  userId: string;
  supabase: Awaited<ReturnType<typeof createClient>>;
}) {
  // Everyone sees the names; only the owner sees the other people's emails (0029).
  const { data: members, error } = await supabase.rpc("list_pet_members", { p_pet: petId });
  if (error) console.error("Failed to load pet members", petId, errorSummary(error));

  const self = members?.find((member) => member.user_id === userId);
  const isOwner = self?.role === "owner";

  return (
    <>
      {self && (
        <section aria-labelledby="pet-profile-title" className="space-y-3 rounded-xl border border-border bg-surface p-4">
          <h2 id="pet-profile-title" className="text-lg font-semibold text-foreground">
            {m.profileTitle}
          </h2>
          <p className="text-sm text-muted">{m.profileHint}</p>
          <OwnProfile member={self} />
        </section>
      )}
      <section aria-labelledby="pet-members-title" className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <h2 id="pet-members-title" className="text-lg font-semibold text-foreground">
          {m.title}
        </h2>
        <p className="text-sm text-muted">{m.description}</p>
        {error || !members ? (
          <p role="alert" className="text-sm text-danger">
            {m.loadError}
          </p>
        ) : (
          <MemberList petId={petId} members={members.filter((member) => member !== self)} isOwner={isOwner} />
        )}
        {members && !isOwner && (
          <>
            <p className="text-sm text-muted">{m.ownerOnlyInvites}</p>
            <ConfirmAction
              label={m.leave}
              question={m.leaveConfirm}
              pendingLabel={m.leaving}
              action={leavePet.bind(null, petId)}
              variant="button"
            />
          </>
        )}
      </section>
      {isOwner && (
        <section aria-labelledby="pet-invite-title" className="space-y-3 rounded-xl border border-border bg-surface p-4">
          <h2 id="pet-invite-title" className="text-lg font-semibold text-foreground">
            {m.inviteTitle}
          </h2>
          <p className="text-sm text-muted">{m.inviteIntro}</p>
          {self.name ? <InvitePanel petId={petId} /> : <p className="text-sm text-foreground">{m.inviteNeedsName}</p>}
          <PendingInvites petId={petId} supabase={supabase} />
        </section>
      )}
      {isOwner && (
        <section aria-labelledby="pet-activity-title" className="space-y-3 rounded-xl border border-border bg-surface p-4">
          <h2 id="pet-activity-title" className="text-lg font-semibold text-foreground">
            {t.activity.sectionTitle}
          </h2>
          <p className="text-sm text-muted">{t.activity.sectionHelp}</p>
          <Link href={`/mascotas/${petId}/historial-de-cambios`} className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
            {t.activity.link}
          </Link>
        </section>
      )}
      {isOwner && (
        <section aria-labelledby="pet-danger-title" className="space-y-3 rounded-xl border border-danger bg-surface p-4">
          <h2 id="pet-danger-title" className="text-lg font-semibold text-foreground">
            {m.dangerTitle}
          </h2>
          <p className="text-sm text-muted">{m.deleteHelp}</p>
          <ConfirmAction
            label={m.deletePet}
            question={m.deleteHelp}
            confirmLabel={m.deleteConfirm}
            pendingLabel={m.deleting}
            action={deletePet.bind(null, petId)}
            variant="button"
          />
        </section>
      )}
    </>
  );
}

async function PendingInvites({
  petId,
  supabase,
}: {
  petId: string;
  supabase: Awaited<ReturnType<typeof createClient>>;
}) {
  // Only the owner can read invites (RLS). Request-time clock: this component is dynamic.
  const { data: invites, error } = await supabase
    .from("pet_invites")
    .select("id, created_at, expires_at")
    .eq("pet_id", petId)
    .is("accepted_at", null)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });
  if (error) console.error("Failed to load pet invites", petId, errorSummary(error));

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-foreground">{m.pendingInvites}</h3>
      {error || !invites ? (
        <p role="alert" className="text-sm text-danger">
          {m.loadError}
        </p>
      ) : (
        <PendingInviteList
          invites={invites.map((invite) => ({
            ...invite,
            revoke: revokeInvite.bind(null, petId, invite.id),
          }))}
        />
      )}
    </div>
  );
}
