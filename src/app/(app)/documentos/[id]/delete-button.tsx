"use client";

import { useState, useTransition } from "react";
import { t } from "@/lib/i18n";
import { deleteDocument } from "../actions";
import { dangerButtonClass } from "../../styles";

export function DeleteButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    if (!window.confirm(t.documents.confirmDelete)) return;
    setError(null);
    startTransition(async () => {
      // On success the action redirects to the list.
      const result = await deleteDocument(id);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={handleClick} disabled={pending} className={`${dangerButtonClass} min-h-11 self-start`}>
        {pending ? t.documents.deleting : t.documents.delete}
      </button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
