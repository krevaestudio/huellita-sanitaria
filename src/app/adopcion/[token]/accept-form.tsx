"use client";

import { useActionState } from "react";
import { t } from "@/lib/i18n";
import { primaryButtonClass } from "../../(app)/styles";
import { acceptAdoption, type AcceptAdoptionState } from "./actions";

const initialState: AcceptAdoptionState = { error: null };

/** `accepted`: the caller already adopted the animal; accepting again only opens it. */
export function AcceptAdoptionForm({ token, accepted = false }: { token: string; accepted?: boolean }) {
  const [state, formAction, pending] = useActionState(acceptAdoption.bind(null, token), initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} aria-busy={pending} className={`${primaryButtonClass} min-h-11`}>
        {accepted ? t.adoption.open : pending ? t.adoption.accepting : t.adoption.accept}
      </button>
    </form>
  );
}
