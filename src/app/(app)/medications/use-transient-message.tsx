"use client";

import { useEffect, useState } from "react";

export type FormMessage = { tone: "error" | "status"; text: string };

/**
 * Message state that is cleared when the route is hidden. With cacheComponents, visited
 * routes stay mounted inside a hidden <Activity>; effects clean up on hide, so a revisit
 * never shows a stale success or error message.
 */
export function useTransientMessage() {
  const [message, setMessage] = useState<FormMessage | null>(null);
  useEffect(() => () => setMessage(null), []);
  return [message, setMessage] as const;
}

export function MessageText({ message }: { message: FormMessage | null }) {
  if (!message) return null;
  return (
    <p
      role={message.tone === "error" ? "alert" : "status"}
      className={`text-sm ${message.tone === "error" ? "text-danger" : "text-muted"}`}
    >
      {message.text}
    </p>
  );
}
