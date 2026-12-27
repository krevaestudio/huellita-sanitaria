"use client";

import { useActionState } from "react";
import { t } from "@/lib/i18n";
import { NameField } from "../../name-field";
import { primaryButtonClass } from "../styles";
import { saveName, type NameState } from "./actions";

const a = t.account;

export function NameForm({ name }: { name: string | null }) {
  const [state, formAction, pending] = useActionState<NameState, FormData>(saveName, { saved: false, error: null, name: name ?? "" });

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <NameField defaultValue={state.name} />
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      {state.saved && (
        <p role="status" className="text-sm text-foreground">
          {a.nameSaved}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${primaryButtonClass} min-h-11 w-full sm:w-auto sm:self-start`}>
        {pending ? a.nameSubmitting : a.nameSubmit}
      </button>
    </form>
  );
}
