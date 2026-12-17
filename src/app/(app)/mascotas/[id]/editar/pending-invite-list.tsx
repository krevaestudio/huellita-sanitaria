"use client";

import { t } from "@/lib/i18n";
import { formatLocalDateTime } from "@/lib/i18n/intl";
import { fill } from "@/lib/medications/text";
import type { MemberActionResult } from "../../actions";
import { ConfirmAction } from "./confirm-action";

const m = t.pets.members;

type PendingInvite = {
  id: string;
  created_at: string;
  expires_at: string;
  revoke: () => Promise<MemberActionResult>;
};

/** Pending invites with a revoke button each. Dates use the browser's time zone. */
export function PendingInviteList({ invites, empty }: { invites: PendingInvite[]; empty: string }) {
  if (invites.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-border">
      {invites.map((invite) => (
        <li key={invite.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <span className="text-sm text-muted" suppressHydrationWarning>
            {fill(m.inviteCreatedOn, { created: formatLocalDateTime(invite.created_at), expires: formatLocalDateTime(invite.expires_at) })}
          </span>
          <ConfirmAction label={m.revoke} question={m.revokeConfirm} pendingLabel={m.revoking} action={invite.revoke} />
        </li>
      ))}
    </ul>
  );
}
