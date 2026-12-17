import Link from "next/link";
import { t } from "@/lib/i18n";
import { MAX_ORGANIZATION_NAME_LENGTH } from "@/lib/organizations/team";
import { ActionForm } from "../../medicacion/action-form";
import { backLinkClass, inputClass, labelClass } from "../../styles";
import { createOrganization } from "../actions";

const o = t.organizations;

export default function NewOrganizationPage() {
  return (
    <section className="mx-auto max-w-xl space-y-4">
      <Link href="/organizaciones" className={backLinkClass}>
        ← {o.back}
      </Link>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-foreground">{o.new.title}</h1>
        <p className="text-sm text-muted">{o.new.intro}</p>
      </header>
      <div className="rounded-xl border border-border bg-surface p-4">
        <ActionForm action={createOrganization} submitLabel={o.new.submit} pendingLabel={o.new.submitting}>
          <label className={labelClass}>
            {o.new.name}
            <input name="name" required maxLength={MAX_ORGANIZATION_NAME_LENGTH} className={inputClass} aria-describedby="org-name-hint" />
            <span id="org-name-hint" className="text-xs font-normal text-muted">
              {o.new.nameHint}
            </span>
          </label>
        </ActionForm>
      </div>
    </section>
  );
}
