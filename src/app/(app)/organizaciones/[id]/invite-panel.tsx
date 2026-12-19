"use client";

import { useEffect, useState, useTransition } from "react";
import { t } from "@/lib/i18n";
import { formatLocalDateTime } from "@/lib/i18n/intl";
import { fill } from "@/lib/medications/text";
import { ORGANIZATION_ROLES, isOrganizationRole, type OrganizationRole } from "@/lib/organizations/team";
import { errorSummary } from "@/lib/security/log";
import { MessageText, useTransientMessage } from "../../medicacion/use-transient-message";
import { field, inputClass, secondaryButtonClass } from "../../styles";
import { createInvite } from "../actions";

const o = t.organizations;
const m = o.invites;

type Invite = { url: string; expiresAt: string | null };

/** Creates a single-use invite link with the chosen role and offers it for copying. */
export function OrganizationInvitePanel({ orgId }: { orgId: string }) {
  const [role, setRole] = useState<OrganizationRole>("volunteer");
  const [pending, startTransition] = useTransition();
  const [invite, setInvite] = useState<Invite | null>(null);
  const [message, setMessage] = useTransientMessage();
  // Forget the link when the route is hidden, so a revisit starts clean.
  useEffect(() => () => setInvite(null), []);

  function handleCreate() {
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await createInvite(orgId, role);
        if (!result.ok) {
          setMessage({ tone: "error", text: result.error });
          return;
        }
        setInvite({ url: result.url, expiresAt: result.expiresAt });
      } catch (unexpected) {
        console.error("Unexpected organization invite error", errorSummary(unexpected));
        setMessage({ tone: "error", text: m.createFailed });
      }
    });
  }

  async function handleCopy() {
    if (!invite) return;
    try {
      await navigator.clipboard.writeText(invite.url);
      setMessage({ tone: "status", text: m.copied });
    } catch {
      setMessage({ tone: "error", text: m.copyFailed });
    }
  }

  // Formatted in the browser so the expiry shows in the user's own time zone.
  const expiry = invite?.expiresAt
    ? formatLocalDateTime(invite.expiresAt)
    : null;

  return (
    <div className="flex flex-col gap-3">
      <label className={field("select")}>
        {m.role}
        <select
          value={role}
          disabled={pending}
          onChange={(event) => isOrganizationRole(event.target.value) && setRole(event.target.value)}
          className={inputClass}
        >
          {ORGANIZATION_ROLES.map((r) => (
            <option key={r} value={r}>
              {o.roles[r]}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        onClick={handleCreate}
        disabled={pending}
        aria-busy={pending}
        className={`${secondaryButtonClass} min-h-11 w-full self-start sm:w-auto`}
      >
        {pending ? m.creating : m.create}
      </button>
      {invite && (
        <div className="flex flex-col gap-2">
          <label className={field("full")}>
            {m.linkLabel}
            <input
              readOnly
              value={invite.url}
              onFocus={(event) => event.currentTarget.select()}
              className={`${inputClass} font-mono text-sm`}
            />
          </label>
          <p className="text-sm text-muted">{expiry ? fill(m.linkHelp, { date: expiry }) : m.linkHelpNoDate}</p>
          <button type="button" onClick={handleCopy} className={`${secondaryButtonClass} min-h-11 self-start`}>
            {m.copy}
          </button>
        </div>
      )}
      <MessageText message={message} />
    </div>
  );
}
