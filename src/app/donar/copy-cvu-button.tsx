"use client";

import { Copy } from "lucide-react";
import { t } from "@/lib/i18n";
import { MessageText, useTransientMessage } from "../(app)/medicacion/use-transient-message";
import { secondaryButtonClass } from "../(app)/styles";

const d = t.donate;

/** Copies the CVU (digits only) to the clipboard and says whether it worked. */
export function CopyCvuButton({ cvu }: { cvu: string }) {
  const [message, setMessage] = useTransientMessage();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(cvu);
      setMessage({ tone: "status", text: d.cvuCopied });
    } catch {
      // No clipboard API (or permission denied): the CVU is visible, so ask to copy it by hand.
      setMessage({ tone: "error", text: d.cvuCopyFailed });
    }
  }

  return (
    <div className="mt-4 flex flex-col items-start gap-2">
      <button type="button" onClick={handleCopy} className={`${secondaryButtonClass} min-h-11 gap-2`}>
        <Copy aria-hidden focusable="false" size={16} />
        {d.copyCvu}
      </button>
      <MessageText message={message} />
    </div>
  );
}
