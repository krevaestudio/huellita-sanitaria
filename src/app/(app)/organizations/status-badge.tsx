import { t } from "@/lib/i18n";
import { isOrganizationStatus } from "@/lib/organizations/team";

/** Status of an organization as a small badge; the long explanation is shown by the caller. */
export function StatusBadge({ status }: { status: string }) {
  const known = isOrganizationStatus(status);
  const tone =
    status === "approved" ? "border-accent text-accent" : status === "rejected" ? "border-danger text-danger" : "border-border text-muted";
  return (
    <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${tone}`}>
      {known ? t.organizations.statuses[status] : status}
    </span>
  );
}
