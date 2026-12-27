import Link from "next/link";
import { t } from "@/lib/i18n";
import { isPetRole, memberDisplay } from "@/lib/pets/members";
import { removeMember, transferOwnership } from "../../actions";
import { ConfirmAction } from "./confirm-action";

const m = t.pets.members;

type Member = { user_id: string; role: string; name: string | null; email: string | null };

function RoleBadge({ role }: { role: string }) {
  return (
    <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">
      {isPetRole(role) && role === "owner" ? m.ownerBadge : m.caregiverBadge}
    </span>
  );
}

/** The viewer's own name and role in the pet. The name is edited in the account page, never here. */
export function OwnProfile({ member }: { member: Member }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-foreground">
        <span className={`min-w-0 break-words ${member.name ? "" : "text-muted"}`}>{member.name ?? m.profileUnnamed}</span>
        <RoleBadge role={member.role} />
      </p>
      <Link href="/mi-cuenta" className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
        {member.name ? m.profileEdit : m.profileAdd}
      </Link>
    </div>
  );
}

/** The other people with access to a pet (never the viewer): each row is a person, with their role as a badge. */
export function MemberList({ petId, members, isOwner }: { petId: string; members: Member[]; isOwner: boolean }) {
  if (members.length === 0) return <p className="text-sm text-muted">{m.noOthers}</p>;
  return (
    <ul className="divide-y divide-border">
      {members.map((member) => {
        const { title, email } = memberDisplay(member);
        return (
          <li key={member.user_id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-foreground">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className={`min-w-0 break-words ${title ? "" : "text-muted"}`}>
                  {title ?? m.unnamed}
                </span>
                <RoleBadge role={member.role} />
              </p>
              {email && <p className="text-sm break-words text-muted">{email}</p>}
            </div>
            {isOwner && (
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
