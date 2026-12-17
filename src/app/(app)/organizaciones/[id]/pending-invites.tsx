"use client";

import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { isOrganizationRole } from "@/lib/organizations/team";
import { ConfirmAction } from "../../mascotas/[id]/editar/confirm-action";
import type { OrganizationActionResult } from "../actions";

const m = t.organizations.invites;

type PendingInvite = {
  id: string;
  role: string;
  created_at: string;
  expires_at: string;
  revoke: () => Promise<OrganizationActionResult>;
};

/** Pending invitations with a revoke button each. Dates use the browser's time zone. */
export function PendingOrganizationInvites({ invites }: { invites: PendingInvite[] }) {
  const format = (value: string) => new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  if (invites.length === 0) return <p className="text-sm text-muted">{m.none}</p>;
  return (
    <ul className="divide-y divide-border">
      {invites.map((invite) => (
        <li key={invite.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <span className="text-sm text-muted" suppressHydrationWarning>
            {fill(m.item, {
              role: isOrganizationRole(invite.role) ? t.organizations.roles[invite.role] : invite.role,
              created: format(invite.created_at),
              expires: format(invite.expires_at),
            })}
          </span>
          <ConfirmAction label={m.revoke} question={m.revokeConfirm} pendingLabel={m.revoking} action={invite.revoke} />
        </li>
      ))}
    </ul>
  );
}
