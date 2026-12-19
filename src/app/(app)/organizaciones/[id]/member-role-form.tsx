"use client";

import { useState, useTransition } from "react";
import { t } from "@/lib/i18n";
import { ORGANIZATION_ROLES, isOrganizationRole, type OrganizationRole } from "@/lib/organizations/team";
import { errorSummary } from "@/lib/security/log";
import { MessageText, useTransientMessage } from "../../medicacion/use-transient-message";
import { inputClass, secondaryButtonClass } from "../../styles";
import { setMemberRole } from "../actions";

const o = t.organizations;

/** Admin-only role picker for one team member. */
export function MemberRoleForm({ orgId, userId, role, label }: { orgId: string; userId: string; role: OrganizationRole; label: string }) {
  const [value, setValue] = useState<OrganizationRole>(role);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useTransientMessage();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await setMemberRole(orgId, userId, value);
        if (!result.ok) {
          setValue(role);
          setMessage({ tone: "error", text: result.error });
          return;
        }
        setMessage({ tone: "status", text: o.team.roleSaved });
      } catch (unexpected) {
        console.error("Unexpected role change error", errorSummary(unexpected));
        setMessage({ tone: "error", text: o.errors.failed });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col items-start gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={`${o.team.changeRole}: ${label}`}
          value={value}
          disabled={pending}
          onChange={(event) => isOrganizationRole(event.target.value) && setValue(event.target.value)}
          className={`${inputClass} min-h-11 w-44!`}
        >
          {ORGANIZATION_ROLES.map((r) => (
            <option key={r} value={r}>
              {o.roles[r]}
            </option>
          ))}
        </select>
        <button type="submit" disabled={pending || value === role} aria-busy={pending} className={`${secondaryButtonClass} min-h-11`}>
          {pending ? o.team.savingRole : o.team.saveRole}
        </button>
      </div>
      <MessageText message={message} />
    </form>
  );
}
