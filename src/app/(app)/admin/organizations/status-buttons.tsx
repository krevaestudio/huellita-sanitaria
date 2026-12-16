"use client";

import { useTransition } from "react";
import { t } from "@/lib/i18n";
import { errorSummary } from "@/lib/security/log";
import { MessageText, useTransientMessage } from "../../medications/use-transient-message";
import { dangerButtonClass, secondaryButtonClass } from "../../styles";
import { setOrganizationStatus } from "./actions";

const a = t.adminOrganizations;

/** Approve and reject buttons; each only shows when it would change the status. */
export function StatusButtons({ id, status }: { id: string; status: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useTransientMessage();

  function change(next: "approved" | "rejected") {
    if (next === "rejected" && !window.confirm(a.confirmReject)) return;
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await setOrganizationStatus(id, next);
        setMessage(result.ok ? { tone: "status", text: result.message ?? a.statusSaved } : { tone: "error", text: result.error });
      } catch (unexpected) {
        console.error("Unexpected status error", errorSummary(unexpected));
        setMessage({ tone: "error", text: a.errors.saveFailed });
      }
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        {status !== "approved" && (
          <button type="button" onClick={() => change("approved")} disabled={pending} aria-busy={pending} className={`${secondaryButtonClass} min-h-11`}>
            {pending ? a.approving : a.approve}
          </button>
        )}
        {status !== "rejected" && (
          <button type="button" onClick={() => change("rejected")} disabled={pending} className={`${dangerButtonClass} min-h-11`}>
            {a.reject}
          </button>
        )}
      </div>
      <MessageText message={message} />
    </div>
  );
}
