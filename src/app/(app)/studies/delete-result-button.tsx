"use client";

import { useTransition } from "react";
import { t } from "@/lib/i18n";
import { MessageText, useTransientMessage } from "../medications/use-transient-message";
import { deleteResult } from "./actions";
import { errorSummary } from "@/lib/security/log";

export function DeleteResultButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useTransientMessage();

  function handleClick() {
    if (!window.confirm(t.studies.confirmDeleteResult)) return;
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await deleteResult(id);
        if (!result.ok) setMessage({ tone: "error", text: result.error });
      } catch (unexpected) {
        console.error("Unexpected delete error", errorSummary(unexpected));
        setMessage({ tone: "error", text: t.studies.errors.deleteFailed });
      }
    });
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" onClick={handleClick} disabled={pending} className="inline-flex min-h-11 items-center px-2 text-left text-danger hover:underline disabled:opacity-60">
        {pending ? t.studies.deleting : t.studies.deleteResult}
      </button>
      <MessageText message={message} />
    </span>
  );
}
