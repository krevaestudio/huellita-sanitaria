"use client";

import { useTransition } from "react";
import { t } from "@/lib/i18n";
import { errorSummary } from "@/lib/security/log";
import { MessageText, useTransientMessage } from "../../medications/use-transient-message";
import { dangerTextButtonClass } from "../../styles";
import { deleteDonation } from "./actions";

const a = t.adminDonations;

export function DeleteDonationButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useTransientMessage();

  function handleClick() {
    if (!window.confirm(a.confirmDelete)) return;
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await deleteDonation(id);
        if (!result.ok) setMessage({ tone: "error", text: result.error });
      } catch (unexpected) {
        console.error("Unexpected delete error", errorSummary(unexpected));
        setMessage({ tone: "error", text: a.errors.deleteFailed });
      }
    });
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" onClick={handleClick} disabled={pending} className={dangerTextButtonClass}>
        {pending ? a.deleting : a.delete}
      </button>
      <MessageText message={message} />
    </span>
  );
}
