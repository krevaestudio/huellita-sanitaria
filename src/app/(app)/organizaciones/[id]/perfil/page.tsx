import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { isUuid } from "@/lib/documents/metadata";
import { t } from "@/lib/i18n";
import {
  MAX_ADDRESS_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_SLUG_LENGTH,
  suggestSlug,
} from "@/lib/organizations/profile";
import { animalListPath } from "@/lib/organizations/animals";
import { displayAddress, donationAddress, profileAddress } from "@/lib/organizations/public-address";
import { MAX_DONATION_LINK_LENGTH } from "@/lib/organizations/team";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";
import { OrganizationBanner } from "../../../../refugios/banner";
import { CopyButton } from "../../../../refugios/copy-button";
import { ConfirmAction } from "../../../mascotas/[id]/editar/confirm-action";
import { ActionForm } from "../../../medicacion/action-form";
import { field, hintClass, inputClass, pageClass, secondaryButtonClass, type FieldWidth } from "../../../styles";
import { PageHeader } from "../../../ui/page-header";
import { RiskZone, Section } from "../../../ui/section";
import { saveProfile, setBanner, setDonationLink, setProfilePublished } from "../../actions";
import { BannerForm } from "./banner-form";

const o = t.organizations;
const p = o.profile;

export default function ProfileSettingsPage({ params }: PageProps<"/organizaciones/[id]/perfil">) {
  return (
    <section className={pageClass}>
      <Suspense fallback={<p className="text-muted">{t.dashboard.loading}</p>}>
        <ProfileSettings params={params} />
      </Suspense>
    </section>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-danger">
      {children}
    </p>
  );
}

async function ProfileSettings({ params }: Pick<PageProps<"/organizaciones/[id]/perfil">, "params">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/iniciar-sesion");
  await requireMfaSatisfied(supabase, `/organizaciones/${id}/perfil`);

  // RLS returns these rows only to the organization's team (and to platform admins).
  const [organization, member, page] = await Promise.all([
    supabase.from("organizations").select("id, name, status, donation_link").eq("id", id).maybeSingle(),
    supabase.from("organization_members").select("role").eq("organization_id", id).eq("user_id", claims.claims.sub).maybeSingle(),
    supabase
      .from("organization_profiles")
      .select("slug, description, whatsapp, instagram, address, banner_path, published")
      .eq("organization_id", id)
      .maybeSingle(),
  ]);
  const error = organization.error ?? member.error ?? page.error;
  if (error) {
    console.error("Failed to load organization profile", id, errorSummary(error));
    return <Notice>{p.loadError}</Notice>;
  }
  const org = organization.data;
  if (!org || !member.data) return <Notice>{o.notFound}</Notice>;

  const header = (
    <PageHeader title={p.title} back={{ href: `/organizaciones/${org.id}`, label: p.back }} description={org.name} />
  );
  if (member.data.role !== "admin") {
    return (
      <>
        {header}
        <p className="text-muted">{p.adminsOnly}</p>
      </>
    );
  }

  const profile = page.data;
  const unpublish = (
    <RiskZone>
      <ConfirmAction
        label={p.status.unpublish}
        question={p.status.unpublishConfirm}
        pendingLabel={p.status.unpublishing}
        action={setProfilePublished.bind(null, org.id, false)}
      />
    </RiskZone>
  );
  const donation = (
    <Section title={o.donation.title} description={o.donation.description}>
      <ActionForm action={setDonationLink.bind(null, org.id)} submitLabel={o.donation.save} pendingLabel={o.donation.saving} layout="fields">
        <Field label={o.donation.label} hint={o.donation.hint} id="donation-hint" width="full">
          <input
            name="donation_link"
            maxLength={MAX_DONATION_LINK_LENGTH}
            defaultValue={org.donation_link ?? ""}
            className={inputClass}
            aria-describedby="donation-hint"
          />
        </Field>
      </ActionForm>
    </Section>
  );

  // Without the approval there is no page to edit. The donation link, which the team sees, and
  // taking down what was published stay available.
  if (org.status !== "approved") {
    return (
      <>
        {header}
        {profile?.published ? (
          <Section title={p.status.title}>
            <p className="text-muted">{p.hidden}</p>
          </Section>
        ) : (
          <p className="text-muted">{p.notApproved}</p>
        )}
        <div className="max-w-xl">{donation}</div>
        {profile?.published && unpublish}
      </>
    );
  }

  const published = Boolean(profile?.slug && profile.published);

  return (
    <>
      {header}

      {/* Two columns on desktop: publication and images on the left, the data to fill in on the right. */}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-6">
          <Section title={p.status.title}>
            {profile?.slug && profile.published ? (
              <>
                <p className="text-foreground">
                  {p.publishedAt} <span className="font-mono break-all">{displayAddress(profileAddress(profile.slug))}</span>
                </p>
                <div className="flex flex-wrap items-start gap-2">
                  <Link href={profileAddress(profile.slug)} className={`${secondaryButtonClass} min-h-11`}>
                    {p.status.open}
                  </Link>
                  <CopyButton
                    label={p.status.copyPage}
                    copied={t.shelterPage.linkCopied}
                    address={profileAddress(profile.slug)}
                    className={`${secondaryButtonClass} min-h-11`}
                  />
                  {org.donation_link && (
                    <CopyButton
                      label={p.status.copyDonation}
                      copied={t.shelterPage.linkCopied}
                      address={donationAddress(profile.slug)}
                      className={`${secondaryButtonClass} min-h-11`}
                    />
                  )}
                </div>
              </>
            ) : profile?.slug ? (
              <>
                <p className="text-muted">{p.status.ready}</p>
                <ConfirmAction
                  key="publish"
                  label={p.status.publish}
                  question={p.status.publishConfirm}
                  pendingLabel={p.status.publishing}
                  action={setProfilePublished.bind(null, org.id, true)}
                  variant="positive"
                />
              </>
            ) : (
              <p className="text-muted">{p.status.needsSlug}</p>
            )}
          </Section>

          <Section title={p.banner.title} description={p.banner.preview}>
            <OrganizationBanner path={profile?.banner_path ?? null} className="aspect-[3/1] w-full max-w-xl rounded-lg" />
            <BannerForm orgId={org.id} />
            {profile?.banner_path && (
              <ConfirmAction
                label={p.banner.remove}
                question={p.banner.removeConfirm}
                pendingLabel={p.banner.removing}
                action={setBanner.bind(null, org.id, null)}
              />
            )}
          </Section>

          <Section title={p.animals.title} description={p.animals.help}>
            <Link href={animalListPath(org.id)} className={`${secondaryButtonClass} min-h-11 w-full sm:w-auto`}>
              {o.animals.open}
            </Link>
          </Section>
        </div>

        <div className="min-w-0 space-y-6">
          <Section title={p.data.title}>
            <ActionForm action={saveProfile.bind(null, org.id)} submitLabel={p.data.save} pendingLabel={p.data.saving} layout="fields">
              <Field label={p.data.slug} hint={p.data.slugHint} id="slug-hint" width="medium">
                {/* The key shows the stored value once saved: it can differ from what was typed. */}
                <input
                  key={profile?.slug}
                  name="slug"
                  required
                  maxLength={MAX_SLUG_LENGTH}
                  autoCapitalize="none"
                  spellCheck={false}
                  defaultValue={profile?.slug ?? suggestSlug(org.name)}
                  aria-describedby="slug-hint"
                  className={inputClass}
                />
              </Field>
              <Field label={p.data.description} hint={p.data.descriptionHint} id="description-hint" width="full">
                <textarea
                  name="description"
                  rows={4}
                  maxLength={MAX_DESCRIPTION_LENGTH}
                  defaultValue={profile?.description ?? ""}
                  aria-describedby="description-hint"
                  className={inputClass}
                />
              </Field>
              <Field label={p.data.whatsapp} hint={p.data.whatsappHint} id="whatsapp-hint" width="medium">
                <input
                  name="whatsapp"
                  type="tel"
                  maxLength={30}
                  defaultValue={profile?.whatsapp ?? ""}
                  aria-describedby="whatsapp-hint"
                  className={inputClass}
                />
              </Field>
              <Field label={p.data.instagram} hint={p.data.instagramHint} id="instagram-hint" width="medium">
                <input
                  key={profile?.instagram}
                  name="instagram"
                  maxLength={200}
                  autoCapitalize="none"
                  spellCheck={false}
                  defaultValue={profile?.instagram ? `@${profile.instagram}` : ""}
                  aria-describedby="instagram-hint"
                  className={inputClass}
                />
              </Field>
              <Field label={p.data.address} hint={p.data.addressHint} id="address-hint" width="full">
                <input
                  name="address"
                  maxLength={MAX_ADDRESS_LENGTH}
                  defaultValue={profile?.address ?? ""}
                  aria-describedby="address-hint"
                  className={inputClass}
                />
              </Field>
            </ActionForm>
          </Section>

          {donation}
        </div>
      </div>

      {published && unpublish}
    </>
  );
}

function Field({ label, hint, id, width, children }: { label: string; hint: string; id: string; width: FieldWidth; children: ReactNode }) {
  return (
    <label className={field(width)}>
      {label}
      {children}
      <span id={id} className={hintClass}>
        {hint}
      </span>
    </label>
  );
}
