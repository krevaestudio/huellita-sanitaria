import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { isUuid } from "@/lib/documents/metadata";
import { fill } from "@/lib/medications/text";
import { isPetRole, memberDisplay } from "@/lib/pets/members";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { ReadOnlyNotice } from "../../../pet-status";
import { pageClass } from "../../../styles";
import { PageHeader } from "../../../ui/page-header";
import { RiskZone, Section } from "../../../ui/section";
import {
  deletePet,
  endShelterAccess,
  leavePet,
  removeMember,
  revokeInvite,
  transferOwnership,
  updatePet,
} from "../../actions";
import { PetForm } from "../../pet-form";
import { ConfirmAction } from "./confirm-action";
import { InvitePanel } from "./invite-panel";
import { PendingInviteList } from "./pending-invite-list";
import { PublicListing } from "./public-listing";
import { errorSummary } from "@/lib/security/log";

const p = t.pets;
const m = p.members;

export default function EditPetPage({ params }: PageProps<"/mascotas/[id]/editar">) {
  return (
    <section className={pageClass}>
      <PageHeader title={p.editTitle} back={{ href: "/", label: p.back }} />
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

  // RLS returns the user's pets and the animals adopted from their organization, which they only read.
  const [{ data: pet, error: petError }, { data: isMember, error: memberError }] = await Promise.all([
    supabase
      .from("pets")
      .select("id, name, species, breed, sex, birth_date, weight_kg, notes, organization_id, shelter_status, intake_date, microchip")
      .eq("id", id)
      .maybeSingle(),
    supabase.rpc("is_pet_member", { target_pet: id }),
  ]);
  const error = petError ?? memberError;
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
  if (!isMember) return <ReadOnlyNotice />;

  return (
    // The form keeps its own column; access and sharing sit next to it on desktop instead of under a half-empty row.
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,36rem)_minmax(0,1fr)]">
      <PetForm action={updatePet.bind(null, pet.id)} defaults={pet} submitLabel={p.save} pendingLabel={p.saving} />
      <div className="min-w-0 space-y-6">
        {pet.organization_id ? (
          <>
            <PublicListing pet={pet} organizationId={pet.organization_id} supabase={supabase} />
            <OrganizationPet petId={pet.id} organizationId={pet.organization_id} supabase={supabase} />
          </>
        ) : (
          <Members petId={pet.id} userId={claims.claims.sub} supabase={supabase} />
        )}
      </div>
    </div>
  );
}

/**
 * Animal of an organization: access comes from the organization's team (roles), so there is no
 * personal caregiver list, leave, invite or transfer (those RPCs need a personal owner row).
 * Owner powers (activity log, delete) come from is_pet_owner, which also covers organization admins.
 */
async function OrganizationPet({
  petId,
  organizationId,
  supabase,
}: {
  petId: string;
  organizationId: string;
  supabase: Awaited<ReturnType<typeof createClient>>;
}) {
  const [{ data: organization, error }, { data: isOwner, error: ownerError }] = await Promise.all([
    supabase.from("organizations").select("name").eq("id", organizationId).maybeSingle(),
    supabase.rpc("is_pet_owner", { target_pet: petId }),
  ]);
  if (error) console.error("Failed to load pet organization", petId, errorSummary(error));
  if (ownerError) console.error("Failed to check pet owner", petId, errorSummary(ownerError));

  return (
    <>
      <Section title={p.organization.title}>
        {organization && <p className="text-foreground">{fill(p.organization.belongsTo, { name: organization.name })}</p>}
        <p className="text-sm text-muted">{p.organization.help}</p>
        {error || ownerError ? (
          <p role="alert" className="text-sm text-danger">
            {m.loadError}
          </p>
        ) : null}
        <Link href={`/organizaciones/${organizationId}`} className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
          {p.organization.open}
        </Link>
      </Section>
      {isOwner && (
        <>
          <Section title={p.adoption.title} description={p.adoption.help}>
            <PendingInvites petId={petId} supabase={supabase} text={p.adoption} />
            <InvitePanel petId={petId} adoption />
          </Section>
          <OwnerSections petId={petId} />
        </>
      )}
    </>
  );
}

/** Adopted animal: the shelter it came from still reads its history until the owner ends that. */
async function ShelterAccess({
  petId,
  isOwner,
  supabase,
}: {
  petId: string;
  isOwner: boolean;
  supabase: Awaited<ReturnType<typeof createClient>>;
}) {
  const { data: adoption, error } = await supabase
    .from("adoptions")
    .select("organization_name")
    .eq("pet_id", petId)
    .maybeSingle();
  if (error) console.error("Failed to load the adoption", petId, errorSummary(error));
  if (!error && !adoption) return null;

  return (
    <Section title={p.adoption.accessTitle}>
      {adoption ? (
        <>
          <p className="text-sm break-words text-muted">{fill(p.adoption.access, { name: adoption.organization_name })}</p>
          {isOwner && (
            <ConfirmAction
              label={p.adoption.endAccess}
              question={fill(p.adoption.endAccessConfirm, { name: adoption.organization_name })}
              pendingLabel={p.adoption.endingAccess}
              action={endShelterAccess.bind(null, petId)}
              variant="button"
            />
          )}
        </>
      ) : (
        <p role="alert" className="text-sm text-danger">
          {p.adoption.accessError}
        </p>
      )}
    </Section>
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
  // Owners see each member's display name or account email, so they can tell caregivers apart
  // before transferring or removing; caregivers never get other members' emails (0013).
  const { data: members, error } = await supabase.rpc("list_pet_members", { p_pet: petId });
  if (error) console.error("Failed to load pet members", petId, errorSummary(error));

  const isOwner = members?.some((member) => member.user_id === userId && member.role === "owner") ?? false;

  return (
    <>
      <Section title={m.title} description={m.description}>
        {error || !members ? (
          <p role="alert" className="text-sm text-danger">
            {m.loadError}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {members.map((member) => {
              const self = member.user_id === userId;
              const shown = memberDisplay(member.label, isPetRole(member.role) ? member.role : "caregiver", {
                owner: m.ownerBadge,
                caregiver: m.caregiverBadge,
              });
              return (
                <li key={member.user_id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-foreground">
                  <span>
                    {shown.name}
                    {self && <span className="text-sm text-muted"> ({m.you})</span>}
                    {shown.badge && (
                      <>
                        {" "}
                        <span className="ml-1 rounded-full border border-border px-2 py-0.5 text-xs text-muted">
                          {shown.badge}
                        </span>
                      </>
                    )}
                  </span>
                  {isOwner && !self && (
                    <span className="flex flex-wrap gap-2">
                      <ConfirmAction
                        label={m.makeOwner}
                        question={m.makeOwnerConfirm}
                        pendingLabel={m.transferring}
                        action={transferOwnership.bind(null, petId, member.user_id)}
                      />
                      <ConfirmAction
                        label={m.remove}
                        question={m.removeConfirm}
                        pendingLabel={m.removing}
                        action={removeMember.bind(null, petId, member.user_id)}
                      />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {isOwner ? (
          <>
            <PendingInvites petId={petId} supabase={supabase} text={m} />
            <InvitePanel petId={petId} />
          </>
        ) : (
          members && <p className="text-sm text-muted">{m.ownerOnlyInvites}</p>
        )}
      </Section>
      <ShelterAccess petId={petId} isOwner={isOwner} supabase={supabase} />
      {isOwner && <OwnerSections petId={petId} />}
      {!isOwner && members && (
        <RiskZone>
          <ConfirmAction
            label={m.leave}
            question={m.leaveConfirm}
            pendingLabel={m.leaving}
            action={leavePet.bind(null, petId)}
            variant="button"
          />
        </RiskZone>
      )}
    </>
  );
}

/** Activity log and delete, for whoever has owner powers over the pet (see is_pet_owner). */
function OwnerSections({ petId }: { petId: string }) {
  return (
    <>
      <Section title={t.activity.sectionTitle} description={t.activity.sectionHelp}>
        <Link href={`/mascotas/${petId}/historial-de-cambios`} className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
          {t.activity.link}
        </Link>
      </Section>
      <RiskZone title={m.dangerTitle} description={m.deleteHelp}>
        <ConfirmAction
          label={m.deletePet}
          question={m.deleteHelp}
          confirmLabel={m.deleteConfirm}
          pendingLabel={m.deleting}
          action={deletePet.bind(null, petId)}
          variant="button"
        />
      </RiskZone>
    </>
  );
}

async function PendingInvites({
  petId,
  supabase,
  text,
}: {
  petId: string;
  supabase: Awaited<ReturnType<typeof createClient>>;
  text: { pendingInvites: string; noPendingInvites: string };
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
      <h3 className="text-sm font-semibold text-foreground">{text.pendingInvites}</h3>
      {error || !invites ? (
        <p role="alert" className="text-sm text-danger">
          {m.loadError}
        </p>
      ) : (
        <PendingInviteList
          empty={text.noPendingInvites}
          invites={invites.map((invite) => ({
            ...invite,
            revoke: revokeInvite.bind(null, petId, invite.id),
          }))}
        />
      )}
    </div>
  );
}
