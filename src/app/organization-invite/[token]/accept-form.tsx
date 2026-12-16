"use client";

import { useActionState } from "react";
import { t } from "@/lib/i18n";
import { primaryButtonClass } from "../../(app)/styles";
import { acceptOrganizationInvite, type AcceptOrganizationInviteState } from "./actions";

const initialState: AcceptOrganizationInviteState = { error: null };

export function AcceptOrganizationInviteForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(acceptOrganizationInvite.bind(null, token), initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} aria-busy={pending} className={`${primaryButtonClass} min-h-11`}>
        {pending ? t.organizationInvite.accepting : t.organizationInvite.accept}
      </button>
    </form>
  );
}
