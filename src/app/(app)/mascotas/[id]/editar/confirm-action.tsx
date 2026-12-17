"use client";

import { useEffect, useState, useTransition } from "react";
import { t } from "@/lib/i18n";
import { isNavigationError } from "@/lib/next/navigation-error";
import { errorSummary } from "@/lib/security/log";
import {
  accentOutlineButtonClass,
  dangerButtonClass,
  dangerTextButtonClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "../../../styles";
import type { MemberActionResult } from "../../actions";

const m = t.pets.members;

type Props = {
  label: string;
  /** Question shown in the confirmation step. */
  question: string;
  confirmLabel?: string;
  pendingLabel: string;
  /** Server action; on success it either returns `{ ok: true }` or redirects. */
  action: () => Promise<MemberActionResult>;
  /** `text` for quiet per-row actions, `button` for a framed danger button, `positive` for one that destroys nothing. */
  variant?: "text" | "button" | "positive";
};

/**
 * Destructive (or public) action with an inline two-step confirmation (no browser dialogs): the first click
 * shows the question with confirm and cancel buttons, the second runs the action.
 */
export function ConfirmAction({ label, question, confirmLabel = m.confirm, pendingLabel, action, variant = "text" }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // With cacheComponents the hidden route stays mounted: start clean on the next visit.
  useEffect(
    () => () => {
      setConfirming(false);
      setError(null);
    },
    [],
  );

  function run() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) setError(result.error);
        setConfirming(false);
      } catch (unexpected) {
        // A redirecting action (leave, delete) also rejects here; Next already navigates for it.
        if (isNavigationError(unexpected)) return;
        console.error("Unexpected member action error", errorSummary(unexpected));
        setError(m.errors.failed);
      }
    });
  }

  const triggerClass = {
    text: dangerTextButtonClass,
    button: `${dangerButtonClass} min-h-11`,
    positive: accentOutlineButtonClass,
  }[variant];
  const confirmClass = variant === "positive" ? primaryButtonClass : dangerButtonClass;

  return (
    <div className="flex flex-col items-start gap-2">
      {confirming ? (
        <div role="group" aria-label={question} className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-foreground">{question}</span>
          <button type="button" onClick={run} disabled={pending} aria-busy={pending} className={`${confirmClass} min-h-11`}>
            {pending ? pendingLabel : confirmLabel}
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            disabled={pending}
            className={`${secondaryButtonClass} min-h-11`}
          >
            {m.cancel}
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className={triggerClass}>
          {label}
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
