"use client";

import { useActionState } from "react";
import { t } from "@/lib/i18n";
import { primaryButtonClass } from "../../(app)/styles";
import { acceptInvite, type AcceptInviteState } from "./actions";

const initialState: AcceptInviteState = { error: null };

export function AcceptInviteForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(acceptInvite.bind(null, token), initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} aria-busy={pending} className={`${primaryButtonClass} min-h-11`}>
        {pending ? t.invite.accepting : t.invite.accept}
      </button>
    </form>
  );
}
