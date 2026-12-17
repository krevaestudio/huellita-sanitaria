"use client";

import { t } from "@/lib/i18n";
import { MessageText, useTransientMessage } from "../(app)/medicacion/use-transient-message";

type Props = {
  label: string;
  copied: string;
  className: string;
} & ({ text: string } | { path: string });

/** Copies a text, or the full address of a page of this installation. */
export function CopyButton({ label, copied, className, ...target }: Props) {
  const [message, setMessage] = useTransientMessage();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText("path" in target ? new URL(target.path, window.location.origin).href : target.text);
      setMessage({ tone: "status", text: copied });
    } catch {
      setMessage({ tone: "error", text: t.shelterPage.copyFailed });
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button type="button" onClick={handleCopy} className={className}>
        {label}
      </button>
      <MessageText message={message} />
    </div>
  );
}
