import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { isUuid } from "@/lib/documents/metadata";
import { locale, t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { animalListPath } from "@/lib/organizations/animals";
import { describeDonationLink } from "@/lib/organizations/donation-link";
import { displayAddress, profileAddress } from "@/lib/organizations/public-address";
import { formatBytes, storageUsagePercent } from "@/lib/organizations/storage";
import { isOrganizationRole, isOrganizationStatus, memberLabels } from "@/lib/organizations/team";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";
import { backLinkClass, secondaryButtonClass } from "../../styles";
import { ConfirmAction } from "../../mascotas/[id]/editar/confirm-action";
import { leaveOrganization, removeMember, revokeInvite } from "../actions";
import { StatusBadge } from "../status-badge";
import { OrganizationInvitePanel } from "./invite-panel";
import { MemberRoleForm } from "./member-role-form";
import { PendingOrganizationInvites } from "./pending-invites";

const o = t.organizations;
const sectionClass = "space-y-3 rounded-xl border border-border bg-surface p-4";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export default function OrganizationPage({ params }: PageProps<"/organizaciones/[id]">) {
  return (
    <section className="mx-auto max-w-xl space-y-4">
      <Link href="/organizaciones" className={backLinkClass}>
        ← {o.back}
      </Link>
      <Suspense fallback={<p className="text-muted">{t.dashboard.loading}</p>}>
        <Organization params={params} />
      </Suspense>
    </section>
  );
}

async function Organization({ params }: Pick<PageProps<"/organizaciones/[id]">, "params">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/iniciar-sesion");
  await requireMfaSatisfied(supabase, `/organizaciones/${id}`);
  const userId = claims.claims.sub;

  // RLS returns the organization only to its members (and to platform admins).
  const { data: org, error } = await supabase
    .from("organizations")
    .select("id, name, status, donation_link, storage_limit_bytes")
    .eq("id", id)
    .maybeSingle();
  const { data: members, error: membersError } = await supabase
    .from("organization_members")
    .select("user_id, role, created_at")
    .eq("organization_id", id)
    .order("created_at");
  if (error || membersError) {
    console.error("Failed to load organization", id, errorSummary(error ?? membersError));
    return (
      <p role="alert" className="text-danger">
        {o.loadError}
      </p>
    );
  }
  const self = members.find((member) => member.user_id === userId);
  // A platform admin can open any organization from the approval page without being on its team.
  if (!org || !self) {
    return (
      <p role="alert" className="text-danger">
        {o.notFound}
      </p>
    );
  }
  const isAdmin = self.role === "admin";
  const status = isOrganizationStatus(org.status) ? org.status : "pending";
  const labels = memberLabels(members, userId, o.roles, o.team.you);

  return (
    <>
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold break-words text-foreground">{org.name}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <StatusBadge status={org.status} />
          <span>
            {o.roleLabel}: {isOrganizationRole(self.role) ? o.roles[self.role] : self.role}
          </span>
        </div>
        <p className="text-sm text-muted">{o.statusHelp[status]}</p>
        {isOrganizationRole(self.role) && <p className="text-sm text-muted">{o.roleHelp[self.role]}</p>}
        <Link href={animalListPath(org.id)} className={`${secondaryButtonClass} min-h-11`}>
          {o.animals.open}
        </Link>
      </header>

      <section aria-labelledby="org-team-title" className={sectionClass}>
        <h2 id="org-team-title" className="text-lg font-semibold text-foreground">
          {o.team.title}
        </h2>
        <p className="text-sm text-muted">{o.team.description}</p>
        <ul className="divide-y divide-border">
          {members.map((member, index) => {
            const isSelf = member.user_id === userId;
            return (
              <li key={member.user_id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-foreground">
                <span className="min-w-0">
                  <span className="block">{labels[index]}</span>
                  {isSelf && <span className="block text-sm text-muted">{isOrganizationRole(member.role) ? o.roles[member.role] : member.role}</span>}
                </span>
                {isAdmin && isOrganizationRole(member.role) && (
                  <span className="flex flex-wrap items-start gap-2">
                    <MemberRoleForm orgId={org.id} userId={member.user_id} role={member.role} label={labels[index]} />
                    {!isSelf && (
                      <ConfirmAction
                        label={o.team.remove}
                        question={o.team.removeConfirm}
                        pendingLabel={o.team.removing}
                        action={removeMember.bind(null, org.id, member.user_id)}
                      />
                    )}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <ConfirmAction
          label={o.team.leave}
          question={o.team.leaveConfirm}
          pendingLabel={o.team.leaving}
          action={leaveOrganization.bind(null, org.id)}
          variant="button"
        />
      </section>

      {isAdmin && (
        <section aria-labelledby="org-invites-title" className={sectionClass}>
          <h2 id="org-invites-title" className="text-lg font-semibold text-foreground">
            {o.invites.title}
          </h2>
          <p className="text-sm text-muted">{o.invites.description}</p>
          <PendingInvites orgId={org.id} supabase={supabase} />
          <OrganizationInvitePanel orgId={org.id} />
        </section>
      )}

      <section aria-labelledby="org-profile-title" className={sectionClass}>
        <h2 id="org-profile-title" className="text-lg font-semibold text-foreground">
          {o.profile.title}
        </h2>
        <p className="text-sm text-muted">{o.profile.teamIntro}</p>
        <PublicPage orgId={org.id} approved={org.status === "approved"} supabase={supabase} />
        <div>
          <h3 className="text-sm font-semibold text-foreground">{o.donation.title}</h3>
          <DonationLink value={org.donation_link} />
        </div>
        {isAdmin && (
          <Link href={`/organizaciones/${org.id}/perfil`} className={`${secondaryButtonClass} min-h-11`}>
            {o.profile.edit}
          </Link>
        )}
      </section>

      <section aria-labelledby="org-storage-title" className={sectionClass}>
        <h2 id="org-storage-title" className="text-lg font-semibold text-foreground">
          {o.storage.title}
        </h2>
        <Storage orgId={org.id} limit={org.storage_limit_bytes} supabase={supabase} />
        <p className="text-sm text-muted">{o.storage.help}</p>
      </section>
    </>
  );
}

/** Where the public page is, for the whole team. */
async function PublicPage({ orgId, approved, supabase }: { orgId: string; approved: boolean; supabase: Supabase }) {
  const { data: profile, error } = await supabase
    .from("organization_profiles")
    .select("slug, published")
    .eq("organization_id", orgId)
    .maybeSingle();
  if (error) {
    console.error("Failed to load organization profile", orgId, errorSummary(error));
    return (
      <p role="alert" className="text-sm text-danger">
        {o.profile.loadError}
      </p>
    );
  }
  if (!profile?.slug || !profile.published) return <p className="text-sm text-muted">{o.profile.unpublished}</p>;
  if (!approved) return <p className="text-sm text-muted">{o.profile.hidden}</p>;
  const address = profileAddress(profile.slug);
  return (
    <p className="text-foreground">
      {o.profile.publishedAt}{" "}
      <Link href={address} className="inline-flex min-h-11 items-center font-medium break-all text-accent hover:underline">
        {displayAddress(address)}
      </Link>
    </p>
  );
}

/** A URL becomes a link only when it is http(s); an alias (or any other value) is plain text. */
function DonationLink({ value }: { value: string | null }) {
  const view = describeDonationLink(value);
  if (!view) return <p className="text-sm text-muted">{o.donation.none}</p>;
  return (
    <p className="text-foreground">
      {view.kind === "link" ? (
        <a
          href={view.href}
          target="_blank"
          rel="noopener noreferrer nofollow"
          aria-label={`${o.donation.open}: ${view.label}`}
          className="inline-flex min-h-11 items-center font-medium break-all text-accent hover:underline"
        >
          {view.label}
        </a>
      ) : (
        <span className="font-mono break-all">{view.text}</span>
      )}
    </p>
  );
}

async function PendingInvites({ orgId, supabase }: { orgId: string; supabase: Supabase }) {
  // Only admins can read invites (RLS). Request-time clock: this component is dynamic.
  const { data: invites, error } = await supabase
    .from("organization_invites")
    .select("id, role, created_at, expires_at")
    .eq("organization_id", orgId)
    .is("accepted_at", null)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });
  if (error) console.error("Failed to load organization invites", orgId, errorSummary(error));

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-foreground">{o.invites.pending}</h3>
      {error || !invites ? (
        <p role="alert" className="text-sm text-danger">
          {o.invites.loadError}
        </p>
      ) : (
        <PendingOrganizationInvites
          invites={invites.map((invite) => ({ ...invite, revoke: revokeInvite.bind(null, orgId, invite.id) }))}
        />
      )}
    </div>
  );
}

async function Storage({ orgId, limit, supabase }: { orgId: string; limit: number; supabase: Supabase }) {
  const { data: used, error } = await supabase.rpc("organization_storage_used", { p_org: orgId });
  if (error || used === null || used === undefined) {
    console.error("Failed to load organization storage", orgId, errorSummary(error));
    return (
      <p role="alert" className="text-sm text-danger">
        {o.storage.loadError}
      </p>
    );
  }
  const percent = storageUsagePercent(used, limit);
  return (
    <div className="space-y-2">
      <p className="text-foreground">
        {fill(o.storage.usage, { used: formatBytes(used, locale), limit: formatBytes(limit, locale) })}
      </p>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={o.storage.title}
        className="h-2 overflow-hidden rounded-full bg-surface-muted"
      >
        <div className={`h-full ${percent >= 100 ? "bg-danger" : "bg-accent"}`} style={{ width: `${percent}%` }} />
      </div>
      {used >= limit && (
        <p role="status" className="text-sm text-danger">
          {o.storage.full}
        </p>
      )}
    </div>
  );
}
