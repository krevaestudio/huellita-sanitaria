import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { t } from "@/lib/i18n";
import { isOrganizationRole } from "@/lib/organizations/team";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/medications/dates";
import { listRowLinkClass, pageClass, primaryButtonClass } from "../styles";
import { PageHeader } from "../ui/page-header";
import { StatusBadge } from "./status-badge";

const o = t.organizations;

/** The organizations the signed-in user belongs to, with their role and approval status. */
export default function OrganizationsPage() {
  return (
    <section className={pageClass}>
      <PageHeader
        title={o.title}
        description={o.intro}
        action={
          <Link href="/organizaciones/nueva" className={`${primaryButtonClass} min-h-11`}>
            {o.create}
          </Link>
        }
      />
      <Suspense fallback={<p className="text-muted">{t.dashboard.loading}</p>}>
        <Organizations />
      </Suspense>
    </section>
  );
}

async function Organizations() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/iniciar-sesion");
  await requireMfaSatisfied(supabase, "/organizaciones");

  // RLS returns only the caller's memberships (and, for platform admins, every organization).
  const userId = claims.claims.sub;
  const { data: memberships, error } = await supabase
    .from("organization_members")
    .select("organization_id, role")
    .eq("user_id", userId);
  const ids = memberships?.map((m) => m.organization_id) ?? [];
  const { data: organizations, error: orgError } = ids.length
    ? await supabase.from("organizations").select("id, name, status, created_at").in("id", ids).order("name")
    : { data: [], error: null };
  if (error || orgError) {
    console.error("Failed to load organizations", errorSummary(error ?? orgError));
    return (
      <p role="alert" className="text-danger">
        {o.loadError}
      </p>
    );
  }

  const roles = new Map(memberships?.map((m) => [m.organization_id, m.role]));

  return (
    <>
      {organizations.length === 0 ? (
        <p className="text-muted">{o.empty}</p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface px-4 py-2">
          {organizations.map((org) => {
            const role = roles.get(org.id);
            return (
              <li key={org.id}>
                <Link href={`/organizaciones/${org.id}`} className={`${listRowLinkClass} items-center justify-between gap-3`}>
                  <span className="min-w-0">
                    <span className="block font-medium break-words text-foreground">{org.name}</span>
                    <span className="block text-sm text-muted">
                      {o.roleLabel}: {isOrganizationRole(role) ? o.roles[role] : role}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-4">
                    <span className="text-sm text-muted">{formatDate(org.created_at.slice(0, 10))}</span>
                    <StatusBadge status={org.status} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
