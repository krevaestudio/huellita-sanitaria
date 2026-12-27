import { t } from "@/lib/i18n";
import { isPetRole, memberDisplay } from "@/lib/pets/members";
import { removeMember, transferOwnership } from "../../actions";
import { ConfirmAction } from "./confirm-action";

const m = t.pets.members;

type Member = { user_id: string; role: string; name: string | null; email: string | null };

/** People with access to a pet: each row is a person, with their role as a badge. */
export function MemberList({ petId, userId, members, isOwner }: { petId: string; userId: string; members: Member[]; isOwner: boolean }) {
  return (
    <ul className="divide-y divide-border">
      {members.map((member) => {
        const self = member.user_id === userId;
        const { title, email } = memberDisplay(member);
        const role = isPetRole(member.role) ? member.role : "caregiver";
        return (
          <li key={member.user_id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-foreground">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className={`min-w-0 break-words ${title ? "" : "text-muted"}`}>
                  {title ?? m.unnamed}
                  {self && <span className="text-sm text-muted"> ({m.you})</span>}
                </span>
                <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">
                  {role === "owner" ? m.ownerBadge : m.caregiverBadge}
                </span>
              </p>
              {email && <p className="text-sm break-words text-muted">{email}</p>}
            </div>
            {isOwner && !self && (
              <span className="flex flex-wrap gap-2">
                <ConfirmAction
                  label={m.makeOwner}
                  question={m.makeOwnerConfirm}
                  pendingLabel={m.transferring}
                  action={transferOwnership.bind(null, petId, member.user_id)}
                />
                <ConfirmAction
                  label={m.remove}
                  question={m.removeConfirm}
                  pendingLabel={m.removing}
                  action={removeMember.bind(null, petId, member.user_id)}
                />
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
