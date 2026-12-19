"use client";

import { useTransition } from "react";
import { t } from "@/lib/i18n";
import { dangerButtonClass } from "../../styles";
import { deleteMedication } from "../actions";
import { MessageText, useTransientMessage } from "../use-transient-message";

export function DeleteMedicationButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useTransientMessage();

  function handleClick() {
    if (!window.confirm(t.medications.confirmDelete)) return;
    setMessage(null);
    startTransition(async () => {
      // On success the action redirects to the list.
      const result = await deleteMedication(id);
      if (result?.error) setMessage({ tone: "error", text: result.error });
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={handleClick} disabled={pending} className={`${dangerButtonClass} min-h-11 self-start`}>
        {pending ? t.medications.deleting : t.medications.delete}
      </button>
      <MessageText message={message} />
    </div>
  );
}
