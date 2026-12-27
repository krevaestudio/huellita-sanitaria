"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { t } from "@/lib/i18n";
import { formatLocalDateTime } from "@/lib/i18n/intl";
import { fill } from "@/lib/medications/text";
import { NameField } from "../../../../name-field";
import { MessageText, useTransientMessage } from "../../../medicacion/use-transient-message";
import { inputClass, labelClass, secondaryButtonClass } from "../../../styles";
import { createAdoptionInvite, createInvite } from "../../actions";
import { errorSummary } from "@/lib/security/log";

const m = t.pets.members;

type Invite = { url: string; expiresAt: string };

/**
 * Creates a single-use link on demand, for a caregiver or an adopter, and offers it for copying.
 * `needsName`: the owner has no name yet, and the people they invite have to know who they are.
 */
export function InvitePanel({ petId, adoption = false, needsName = false }: { petId: string; adoption?: boolean; needsName?: boolean }) {
  const text = adoption ? t.pets.adoption : m;
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [invite, setInvite] = useState<Invite | null>(null);
  const [message, setMessage] = useTransientMessage();
  // Like the message: forget the link when the route is hidden, so a revisit starts clean.
  useEffect(() => () => setInvite(null), []);

  function handleCreate(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await (adoption ? createAdoptionInvite(petId) : createInvite(petId, needsName ? name : undefined));
        if (!result.ok) {
          setMessage({ tone: "error", text: result.error });
          return;
        }
        setInvite({ url: result.url, expiresAt: result.expiresAt });
      } catch (unexpected) {
        console.error("Unexpected invite error", errorSummary(unexpected));
        setMessage({ tone: "error", text: text.inviteFailed });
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
  const expiry = invite ? formatLocalDateTime(invite.expiresAt) : null;

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={handleCreate} className="flex flex-col gap-3">
        {needsName && <NameField value={name} onChange={(event) => setName(event.target.value)} label={m.inviterNameLabel} hint={m.inviterNameHint} />}
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className={`${secondaryButtonClass} min-h-11 self-start`}
        >
          {pending ? m.creating : text.createInvite}
        </button>
      </form>
      {invite && (
        <div className="flex flex-col gap-2">
          <label className={labelClass}>
            {text.inviteLabel}
            <input
              readOnly
              value={invite.url}
              onFocus={(event) => event.currentTarget.select()}
              className={`${inputClass} font-mono text-sm`}
            />
          </label>
          <p className="text-sm text-muted">{fill(text.inviteHelp, { date: expiry ?? "" })}</p>
          <button type="button" onClick={handleCopy} className={`${secondaryButtonClass} min-h-11 self-start`}>
            {m.copy}
          </button>
        </div>
      )}
      <MessageText message={message} />
    </div>
  );
}
