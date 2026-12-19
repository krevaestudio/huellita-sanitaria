import { Suspense } from "react";
import { locale, t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { formatBytes, storageLimitFields } from "@/lib/organizations/storage";
import { sortForApproval } from "@/lib/organizations/team";
import { errorSummary } from "@/lib/security/log";
import { ActionForm } from "../../medicacion/action-form";
import { field, fieldRowClass, hintClass, inputClass, pageClass } from "../../styles";
import { PageHeader } from "../../ui/page-header";
import { Section } from "../../ui/section";
import { StatusBadge } from "../../organizaciones/status-badge";
import { setStorageLimit } from "./actions";
import { requirePlatformAdmin } from "../donaciones/admin";
import { StatusButtons } from "./status-buttons";

const a = t.adminOrganizations;

/** Platform admins approve or reject organizations and set each one's storage limit. */
export default function AdminOrganizationsPage() {
  return (
    <section className={pageClass}>
      <Suspense fallback={<p className="text-muted">{t.dashboard.loading}</p>}>
        <AdminOrganizations />
      </Suspense>
    </section>
  );
}

async function AdminOrganizations() {
  const supabase = await requirePlatformAdmin("/administracion/organizaciones");
  // Platform admins read every organization (RLS, 0016).
  const { data, error } = await supabase
    .from("organizations")
    .select("id, name, status, created_at, storage_limit_bytes");
  if (error) console.error("Failed to load organizations", errorSummary(error));
  const organizations = data ? sortForApproval(data) : null;

  return (
    <>
      <PageHeader title={a.title} description={a.intro} />
      {!organizations ? (
        <p role="alert" className="text-danger">
          {a.loadError}
        </p>
      ) : organizations.length === 0 ? (
        <p className="text-muted">{a.empty}</p>
      ) : (
        <ul className="grid gap-6 lg:grid-cols-2">
          {organizations.map((org) => {
            const limit = storageLimitFields(org.storage_limit_bytes);
            return (
              <li key={org.id}>
                <Section>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium break-words text-foreground">{org.name}</p>
                      <p className="text-sm text-muted" suppressHydrationWarning>
                        {fill(a.created, { date: new Date(org.created_at).toLocaleDateString(locale) })} ·{" "}
                        {formatBytes(org.storage_limit_bytes, locale)}
                      </p>
                    </div>
                    <StatusBadge status={org.status} />
                  </div>
                  <StatusButtons id={org.id} status={org.status} />
                  <ActionForm action={setStorageLimit.bind(null, org.id)} submitLabel={a.limitSave} pendingLabel={a.limitSaving} layout="fields">
                    <div className={fieldRowClass}>
                      <label className={field("short")}>
                        {a.limitLabel}
                        <input
                          name="amount"
                          required
                          inputMode="decimal"
                          defaultValue={limit.amount}
                          className={inputClass}
                          aria-describedby={`limit-hint-${org.id}`}
                        />
                      </label>
                      <label className={field("short")}>
                        {a.limitUnit}
                        <select name="unit" defaultValue={limit.unit} className={inputClass}>
                          <option value="mb">MB</option>
                          <option value="gb">GB</option>
                        </select>
                      </label>
                    </div>
                    <span id={`limit-hint-${org.id}`} className={`-mt-2 ${hintClass}`}>
                      {a.limitHint}
                    </span>
                  </ActionForm>
                </Section>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
