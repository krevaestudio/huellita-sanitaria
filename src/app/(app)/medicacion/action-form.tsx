"use client";

import { useRouter } from "next/navigation";
import { useTransition, type FormEvent, type ReactNode } from "react";
import { t } from "@/lib/i18n";
import { primaryButtonClass } from "../styles";
import type { ActionResult } from "./actions";
import { MessageText, useTransientMessage } from "./use-transient-message";
import { errorSummary } from "@/lib/security/log";

type Props = {
  /** A server action (possibly bound to an id). */
  action: (formData: FormData) => Promise<ActionResult>;
  submitLabel: string;
  pendingLabel: string;
  /** Clear the inputs after a successful save that stays on the page. */
  resetOnSuccess?: boolean;
  children: ReactNode;
};

export function ActionForm({ action, submitLabel, pendingLabel, resetOnSuccess = false, children }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useTransientMessage();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await action(data);
        if (!result.ok) {
          setMessage({ tone: "error", text: result.error });
          return;
        }
        // The route stays mounted after navigating away, so reset explicitly.
        if (resetOnSuccess || result.redirectTo) form.reset();
        if (result.redirectTo) {
          router.push(result.redirectTo);
          return;
        }
        setMessage(result.message ? { tone: "status", text: result.message } : null);
      } catch (unexpected) {
        console.error("Unexpected form error", errorSummary(unexpected));
        setMessage({ tone: "error", text: t.medications.errors.saveFailed });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <fieldset disabled={pending} className="flex flex-col gap-4">
        {children}
      </fieldset>
      <MessageText message={message} />
      <button type="submit" disabled={pending} aria-busy={pending} className={primaryButtonClass}>
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
