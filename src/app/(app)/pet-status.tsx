import { Suspense, type ReactNode } from "react";
import { t } from "@/lib/i18n";
import { getPetChoices } from "@/lib/pet";

/** Shown when the current pet could not be resolved (lookup error or no membership). */
export function PetUnavailable({ error }: { error: boolean }) {
  if (error) {
    return (
      <p role="alert" className="text-danger">
        {t.dashboard.loadError}
      </p>
    );
  }
  return (
    <div className="rounded-xl border border-warning-border bg-warning-bg p-4 text-warning-fg">
      <p className="font-medium">{t.dashboard.notMemberTitle}</p>
      <p className="mt-1 text-sm">{t.dashboard.notMemberBody}</p>
    </div>
  );
}

/** Shown to a shelter's team on an animal that was adopted: they read its history but cannot change it. */
export function ReadOnlyNotice() {
  return <p className="rounded-xl border border-border bg-surface p-4 text-muted">{t.pets.adoption.readOnly}</p>;
}

/**
 * Hides controls that change records while the current pet is read-only. They are also the fallback,
 * so they stay in the static shell for everyone else. The database refuses the change in any case.
 */
export function EditorsOnly({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={children}>
      <UnlessReadOnly>{children}</UnlessReadOnly>
    </Suspense>
  );
}

async function UnlessReadOnly({ children }: { children: ReactNode }) {
  const { current } = await getPetChoices();
  return current?.readOnly ? null : children;
}
