"use client";

import { useActionState } from "react";
import { t } from "@/lib/i18n";
import type { DocumentMetadata } from "@/lib/documents/metadata";
import { updateDocument, type EditState } from "../actions";
import { MetadataFields } from "../metadata-fields";
import { fieldStackClass, formColumnClass, submitButtonClass } from "../../styles";
import { FormActions } from "../../ui/form-actions";

const initialState: EditState = { status: "idle", message: null };

export function EditForm({ id, defaults }: { id: string; defaults: DocumentMetadata }) {
  const [state, formAction, pending] = useActionState(updateDocument.bind(null, id), initialState);

  return (
    <form action={formAction} className={formColumnClass}>
      <fieldset disabled={pending} className={`min-w-0 ${fieldStackClass}`}>
        <MetadataFields defaults={defaults} />
      </fieldset>
      {state.message && (
        <p role={state.status === "error" ? "alert" : "status"} className={`text-sm ${state.status === "error" ? "text-danger" : "text-muted"}`}>
          {state.message}
        </p>
      )}
      <FormActions>
        <button type="submit" disabled={pending} className={submitButtonClass}>
          {pending ? t.documents.saving : t.documents.save}
        </button>
      </FormActions>
    </form>
  );
}
