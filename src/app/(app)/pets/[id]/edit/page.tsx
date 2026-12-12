import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { isUuid } from "@/lib/documents/metadata";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { backLinkClass } from "../../../styles";
import { updatePet } from "../../actions";
import { PetForm } from "../../pet-form";
import { InvitePanel } from "./invite-panel";
import { errorSummary } from "@/lib/security/log";

const p = t.pets;
const m = p.members;

export default function EditPetPage({ params }: PageProps<"/pets/[id]/edit">) {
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

async function EditPet({ params }: Pick<PageProps<"/pets/[id]/edit">, "params">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/login");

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
  // RLS lets members read their pets' memberships. Emails live in auth.users and are not exposed.
  const { data: members, error } = await supabase
    .from("pet_members")
    .select("user_id, display_name")
    .eq("pet_id", petId)
    .order("created_at");
  if (error) console.error("Failed to load pet members", petId, errorSummary(error));

  return (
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
        <ul className="divide-y divide-border">
          {members.map((member) => (
            <li key={member.user_id} className="py-2 text-foreground">
              {member.display_name || m.unnamed}
              {member.user_id === userId && <span className="text-sm text-muted"> ({m.you})</span>}
            </li>
          ))}
        </ul>
      )}
      <InvitePanel petId={petId} />
    </section>
  );
}
