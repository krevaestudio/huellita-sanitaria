"use client";

import { t } from "@/lib/i18n";
import { MessageText, useTransientMessage } from "../(app)/medicacion/use-transient-message";

type Props = {
  label: string;
  copied: string;
  className: string;
} & ({ text: string } | { address: string });

/** Copies a text, or an address completed with this site when it is only a path. */
export function CopyButton({ label, copied, className, ...target }: Props) {
  const [message, setMessage] = useTransientMessage();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText("address" in target ? new URL(target.address, window.location.origin).href : target.text);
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
