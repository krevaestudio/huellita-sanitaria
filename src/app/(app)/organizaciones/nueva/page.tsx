import { t } from "@/lib/i18n";
import { MAX_ORGANIZATION_NAME_LENGTH } from "@/lib/organizations/team";
import { ActionForm } from "../../medicacion/action-form";
import { field, fieldSpanTwoClass, hintClass, inputClass, pageClass } from "../../styles";
import { FieldGrid } from "../../ui/field-grid";
import { PageHeader } from "../../ui/page-header";
import { Section } from "../../ui/section";
import { createOrganization } from "../actions";

const o = t.organizations;

export default function NewOrganizationPage() {
  return (
    <section className={pageClass}>
      <PageHeader title={o.new.title} description={o.new.intro} back={{ href: "/organizaciones", label: o.back }} />
      <ActionForm action={createOrganization} submitLabel={o.new.submit} pendingLabel={o.new.submitting} layout="sections">
        <Section>
          <FieldGrid>
            <label className={`${field("full")} ${fieldSpanTwoClass}`}>
              {o.new.name}
              <input name="name" required maxLength={MAX_ORGANIZATION_NAME_LENGTH} className={inputClass} aria-describedby="org-name-hint" />
              <span id="org-name-hint" className={hintClass}>
                {o.new.nameHint}
              </span>
            </label>
          </FieldGrid>
        </Section>
      </ActionForm>
    </section>
  );
}
