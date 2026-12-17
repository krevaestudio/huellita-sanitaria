"use client";

import { useFormStatus } from "react-dom";
import { t } from "@/lib/i18n";
import { primaryButtonClass } from "../../(app)/styles";

/** Disabled while it submits: the link works once, so a second press would report it as used. */
export function ConfirmButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${primaryButtonClass} min-h-11 w-full`}>
      {pending ? t.auth.confirmLinkSubmitting : label}
    </button>
  );
}
