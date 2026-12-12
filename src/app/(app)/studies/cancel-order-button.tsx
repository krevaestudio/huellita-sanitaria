"use client";

import { useTransition } from "react";
import { t } from "@/lib/i18n";
import { dangerTextButtonClass } from "../styles";
import { MessageText, useTransientMessage } from "../medications/use-transient-message";
import { cancelStudyOrder } from "./actions";
import { errorSummary } from "@/lib/security/log";

export function CancelOrderButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useTransientMessage();

  function handleClick() {
    if (!window.confirm(t.studies.confirmCancel)) return;
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await cancelStudyOrder(id);
        if (!result.ok) setMessage({ tone: "error", text: result.error });
      } catch (unexpected) {
        console.error("Unexpected cancel error", errorSummary(unexpected));
        setMessage({ tone: "error", text: t.studies.errors.saveFailed });
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" onClick={handleClick} disabled={pending} className={dangerTextButtonClass}>
        {pending ? t.studies.cancelling : t.studies.cancel}
      </button>
      <MessageText message={message} />
    </div>
  );
}
