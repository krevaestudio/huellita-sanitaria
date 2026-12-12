import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { isUuid } from "@/lib/documents/metadata";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { backLinkClass } from "../../../styles";
import { updatePet } from "../../actions";
import { PetForm } from "../../pet-form";

const p = t.pets;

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
    console.error("Failed to load pet", id, error);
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
    <div className="rounded-xl border border-border bg-surface p-4">
      <PetForm action={updatePet.bind(null, pet.id)} defaults={pet} submitLabel={p.save} pendingLabel={p.saving} />
    </div>
  );
}
