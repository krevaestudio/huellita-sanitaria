"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { t } from "@/lib/i18n";

/** Shown when `/autenticacion/confirmar` could not verify an email link (expired or already used). */
export function ConfirmNotice() {
  return (
    <Suspense fallback={null}>
      <Notice />
    </Suspense>
  );
}

function Notice() {
  if (useSearchParams().get("confirm") !== "failed") return null;
  return (
    <p role="alert" className="mb-4 text-center text-sm text-danger">
      {t.auth.confirmFailed}
    </p>
  );
}
