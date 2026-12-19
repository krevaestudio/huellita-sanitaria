import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { isUuid } from "@/lib/documents/metadata";
import { t } from "@/lib/i18n";
import { todayIn } from "@/lib/medications/dates";
import { getPetChoices } from "@/lib/pet";
import { createClient } from "@/lib/supabase/server";
import { pageClass } from "../../styles";
import { PageHeader } from "../../ui/page-header";
import { createPet } from "../actions";
import { PetForm } from "../pet-form";
import { errorSummary } from "@/lib/security/log";

const p = t.pets;

export default function NewPetPage({ searchParams }: PageProps<"/mascotas/nueva">) {
  return (
    <section className={pageClass}>
      <Suspense fallback={<p className="text-muted">{t.dashboard.loading}</p>}>
        <NewPet searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function NewPet({ searchParams }: Pick<PageProps<"/mascotas/nueva">, "searchParams">) {
  const { organizacion } = await searchParams;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/iniciar-sesion");

  // The organization whose animal list this page was opened from.
  const organizationId = typeof organizacion === "string" && isUuid(organizacion) ? organizacion : null;

  // First pet: show the onboarding copy and no way back to an empty dashboard.
  const { current, error } = await getPetChoices();
  const onboarding = !error && !current;
  // No visible pet may also mean the second factor is still pending (RLS hides them at aal1).
  if (onboarding) {
    await requireMfaSatisfied(supabase, `/mascotas/nueva${organizationId ? `?organizacion=${organizationId}` : ""}`);
  }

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
      <PageHeader
        title={onboarding ? p.onboardingTitle : p.newTitle}
        back={onboarding ? undefined : { href: "/", label: p.back }}
        description={onboarding ? p.onboardingBody : undefined}
      />
      <PetForm
        key={organizationId}
        action={createPet}
        submitLabel={p.create}
        pendingLabel={p.creating}
        organizations={approved ?? []}
        defaultOrganizationId={approved?.find((organization) => organization.id === organizationId)?.id}
        today={todayIn(new Date())}
      />
    </>
  );
}
