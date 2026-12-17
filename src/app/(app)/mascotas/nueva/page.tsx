import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { backLinkClass } from "../../styles";
import { createPet } from "../actions";
import { PetForm } from "../pet-form";
import { errorSummary } from "@/lib/security/log";

const p = t.pets;

export default function NewPetPage() {
  return (
    <section className="space-y-4">
      <Suspense fallback={<p className="text-muted">{t.dashboard.loading}</p>}>
        <NewPet />
      </Suspense>
    </section>
  );
}

async function NewPet() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/iniciar-sesion");

  // First pet: show the onboarding copy and no way back to an empty dashboard.
  const { data: existing, error } = await supabase
    .from("pet_members")
    .select("pet_id")
    .eq("user_id", claims.claims.sub)
    .limit(1);
  if (error) console.error("Failed to check existing pets", errorSummary(error));
  const onboarding = !error && existing.length === 0;
  // No visible pet may also mean the second factor is still pending (RLS hides them at aal1).
  if (onboarding) await requireMfaSatisfied(supabase, "/mascotas/nueva");

  // Animals can also belong to an approved organization the user is a member of (platform admins
  // read every organization, so the list is limited to the caller's memberships).
  const { data: memberships, error: membershipError } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", claims.claims.sub);
  const { data: approved, error: approvedError } = memberships?.length
    ? await supabase
        .from("organizations")
        .select("id, name")
        .eq("status", "approved")
        .in(
          "id",
          memberships.map((m) => m.organization_id),
        )
        .order("name")
    : { data: [], error: null };
  if (membershipError || approvedError) {
    console.error("Failed to load organizations", errorSummary(membershipError ?? approvedError));
  }

  return (
    <>
      {!onboarding && (
        <Link href="/" className={backLinkClass}>
          ← {p.back}
        </Link>
      )}
      <header>
        <h1 className="text-2xl font-semibold text-foreground">{onboarding ? p.onboardingTitle : p.newTitle}</h1>
        {onboarding && <p className="mt-1 text-muted">{p.onboardingBody}</p>}
      </header>
      <div className="rounded-xl border border-border bg-surface p-4">
        <PetForm action={createPet} submitLabel={p.create} pendingLabel={p.creating} organizations={approved ?? []} />
      </div>
    </>
  );
}
