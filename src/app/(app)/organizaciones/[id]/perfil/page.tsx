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
import { backLinkClass, inputClass, labelClass, secondaryButtonClass } from "../../../styles";
import { saveProfile, setBanner, setDonationLink, setProfilePublished } from "../../actions";
import { BannerForm } from "./banner-form";

const o = t.organizations;
const p = o.profile;
const sectionClass = "space-y-3 rounded-xl border border-border bg-surface p-4";

export default function ProfileSettingsPage({ params }: PageProps<"/organizaciones/[id]/perfil">) {
  return (
    <section className="mx-auto max-w-xl space-y-4">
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
    <>
      <Link href={`/organizaciones/${org.id}`} className={backLinkClass}>
        ← {p.back}
      </Link>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-foreground">{p.title}</h1>
        <p className="break-words text-muted">{org.name}</p>
      </header>
    </>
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
    <ConfirmAction
      label={p.status.unpublish}
      question={p.status.unpublishConfirm}
      pendingLabel={p.status.unpublishing}
      action={setProfilePublished.bind(null, org.id, false)}
    />
  );
  const donation = (
    <section aria-labelledby="org-donation-title" className={sectionClass}>
      <h2 id="org-donation-title" className="text-lg font-semibold text-foreground">
        {o.donation.title}
      </h2>
      <p className="text-sm text-muted">{o.donation.description}</p>
      <ActionForm action={setDonationLink.bind(null, org.id)} submitLabel={o.donation.save} pendingLabel={o.donation.saving}>
        <Field label={o.donation.label} hint={o.donation.hint} id="donation-hint">
          <input
            name="donation_link"
            maxLength={MAX_DONATION_LINK_LENGTH}
            defaultValue={org.donation_link ?? ""}
            className={inputClass}
            aria-describedby="donation-hint"
          />
        </Field>
      </ActionForm>
    </section>
  );

  // Without the approval there is no page to edit. The donation link, which the team sees, and
  // taking down what was published stay available.
  if (org.status !== "approved") {
    return (
      <>
        {header}
        {profile?.published ? (
          <section aria-labelledby="profile-status-title" className={sectionClass}>
            <h2 id="profile-status-title" className="text-lg font-semibold text-foreground">
              {p.status.title}
            </h2>
            <p className="text-muted">{p.hidden}</p>
            {unpublish}
          </section>
        ) : (
          <p className="text-muted">{p.notApproved}</p>
        )}
        {donation}
      </>
    );
  }

  return (
    <>
      {header}

      <section aria-labelledby="profile-status-title" className={sectionClass}>
        <h2 id="profile-status-title" className="text-lg font-semibold text-foreground">
          {p.status.title}
        </h2>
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
            {unpublish}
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
      </section>

      <section aria-labelledby="profile-banner-title" className={sectionClass}>
        <h2 id="profile-banner-title" className="text-lg font-semibold text-foreground">
          {p.banner.title}
        </h2>
        <p className="text-sm text-muted">{p.banner.preview}</p>
        <OrganizationBanner path={profile?.banner_path ?? null} className="aspect-[3/1] w-full rounded-lg" />
        <BannerForm orgId={org.id} />
        {profile?.banner_path && (
          <ConfirmAction
            label={p.banner.remove}
            question={p.banner.removeConfirm}
            pendingLabel={p.banner.removing}
            action={setBanner.bind(null, org.id, null)}
          />
        )}
      </section>

      <section aria-labelledby="profile-data-title" className={sectionClass}>
        <h2 id="profile-data-title" className="text-lg font-semibold text-foreground">
          {p.data.title}
        </h2>
        <ActionForm action={saveProfile.bind(null, org.id)} submitLabel={p.data.save} pendingLabel={p.data.saving}>
          <Field label={p.data.slug} hint={p.data.slugHint} id="slug-hint">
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
          <Field label={p.data.description} hint={p.data.descriptionHint} id="description-hint">
            <textarea
              name="description"
              rows={4}
              maxLength={MAX_DESCRIPTION_LENGTH}
              defaultValue={profile?.description ?? ""}
              aria-describedby="description-hint"
              className={inputClass}
            />
          </Field>
          <Field label={p.data.whatsapp} hint={p.data.whatsappHint} id="whatsapp-hint">
            <input
              name="whatsapp"
              type="tel"
              maxLength={30}
              defaultValue={profile?.whatsapp ?? ""}
              aria-describedby="whatsapp-hint"
              className={inputClass}
            />
          </Field>
          <Field label={p.data.instagram} hint={p.data.instagramHint} id="instagram-hint">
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
          <Field label={p.data.address} hint={p.data.addressHint} id="address-hint">
            <input
              name="address"
              maxLength={MAX_ADDRESS_LENGTH}
              defaultValue={profile?.address ?? ""}
              aria-describedby="address-hint"
              className={inputClass}
            />
          </Field>
        </ActionForm>
      </section>

      <section aria-labelledby="profile-animals-title" className={sectionClass}>
        <h2 id="profile-animals-title" className="text-lg font-semibold text-foreground">
          {p.animals.title}
        </h2>
        <p className="text-sm text-muted">{p.animals.help}</p>
        <Link href={animalListPath(org.id)} className={`${secondaryButtonClass} min-h-11`}>
          {o.animals.open}
        </Link>
      </section>

      {donation}
    </>
  );
}

function Field({ label, hint, id, children }: { label: string; hint: string; id: string; children: ReactNode }) {
  return (
    <label className={labelClass}>
      {label}
      {children}
      <span id={id} className="text-xs font-normal text-muted">
        {hint}
      </span>
    </label>
  );
}
