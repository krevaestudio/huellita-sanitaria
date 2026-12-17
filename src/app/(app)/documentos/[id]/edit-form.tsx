"use client";

import { useActionState } from "react";
import { t } from "@/lib/i18n";
import type { DocumentMetadata } from "@/lib/documents/metadata";
import { updateDocument, type EditState } from "../actions";
import { MetadataFields } from "../metadata-fields";
import { primaryButtonClass } from "../../styles";

const initialState: EditState = { status: "idle", message: null };

export function EditForm({ id, defaults }: { id: string; defaults: DocumentMetadata }) {
  const [state, formAction, pending] = useActionState(updateDocument.bind(null, id), initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <fieldset disabled={pending} className="flex flex-col gap-4">
        <MetadataFields defaults={defaults} />
      </fieldset>
      {state.message && (
        <p role={state.status === "error" ? "alert" : "status"} className={`text-sm ${state.status === "error" ? "text-danger" : "text-muted"}`}>
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? t.documents.saving : t.documents.save}
      </button>
    </form>
  );
}
