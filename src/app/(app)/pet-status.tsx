import { t } from "@/lib/i18n";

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
