import { Suspense } from "react";
import { locale, t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { formatBytes, storageLimitFields } from "@/lib/organizations/storage";
import { sortForApproval } from "@/lib/organizations/team";
import { errorSummary } from "@/lib/security/log";
import { ActionForm } from "../../medicacion/action-form";
import { inputClass, labelClass } from "../../styles";
import { StatusBadge } from "../../organizaciones/status-badge";
import { setStorageLimit } from "./actions";
import { requirePlatformAdmin } from "../donaciones/admin";
import { StatusButtons } from "./status-buttons";

const a = t.adminOrganizations;

/** Platform admins approve or reject organizations and set each one's storage limit. */
export default function AdminOrganizationsPage() {
  return (
    <section className="mx-auto max-w-xl space-y-4">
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
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-foreground">{a.title}</h1>
        <p className="text-sm text-muted">{a.intro}</p>
      </header>
      {!organizations ? (
        <p role="alert" className="text-danger">
          {a.loadError}
        </p>
      ) : organizations.length === 0 ? (
        <p className="text-muted">{a.empty}</p>
      ) : (
        <ul className="space-y-3">
          {organizations.map((org) => {
            const limit = storageLimitFields(org.storage_limit_bytes);
            return (
              <li key={org.id} className="space-y-3 rounded-xl border border-border bg-surface p-4">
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
                <ActionForm action={setStorageLimit.bind(null, org.id)} submitLabel={a.limitSave} pendingLabel={a.limitSaving}>
                  <div className="grid grid-cols-[1fr_auto] gap-3">
                    <label className={labelClass}>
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
                    <label className={labelClass}>
                      {a.limitUnit}
                      <select name="unit" defaultValue={limit.unit} className={inputClass}>
                        <option value="mb">MB</option>
                        <option value="gb">GB</option>
                      </select>
                    </label>
                  </div>
                  <span id={`limit-hint-${org.id}`} className="-mt-2 text-xs text-muted">
                    {a.limitHint}
                  </span>
                </ActionForm>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
