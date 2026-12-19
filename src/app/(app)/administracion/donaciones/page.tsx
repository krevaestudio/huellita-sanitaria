import Link from "next/link";
import { Suspense } from "react";
import { locale, t } from "@/lib/i18n";
import { listDonations } from "@/lib/donations/data";
import { formatDonationAmount, formatDonationDate } from "@/lib/donations/donation";
import { todayIn } from "@/lib/medications/dates";
import { ActionForm } from "../../medicacion/action-form";
import { detailsBodyClass, detailsClass, pageClass, summaryClass } from "../../styles";
import { PageHeader } from "../../ui/page-header";
import { addDonation } from "./actions";
import { requirePlatformAdmin } from "./admin";
import { DeleteDonationButton } from "./delete-button";
import { DonationFields } from "./fields";

const a = t.adminDonations;

/** Platform admins enter the donations shown on the public /donar page. */
export default function AdminDonationsPage() {
  return (
    <section className={pageClass}>
      <Suspense fallback={<p className="text-muted">{t.dashboard.loading}</p>}>
        <AdminDonations />
      </Suspense>
    </section>
  );
}

async function AdminDonations() {
  const supabase = await requirePlatformAdmin("/administracion/donaciones");
  const donations = await listDonations(supabase);

  return (
    <>
      <div className="space-y-1">
        <PageHeader title={a.title} description={a.intro} />
        <Link href="/donar" className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
          {a.publicPage}
        </Link>
      </div>

      <details className={detailsClass} open={donations?.length === 0}>
        <summary className={summaryClass}>{a.addTitle}</summary>
        <div className={detailsBodyClass}>
          <ActionForm action={addDonation} submitLabel={a.add} pendingLabel={a.adding} resetOnSuccess layout="fields">
            <DonationFields today={todayIn(new Date())} />
          </ActionForm>
        </div>
      </details>

      {!donations ? (
        <p role="alert" className="text-danger">{t.donate.loadError}</p>
      ) : donations.length === 0 ? (
        <p className="text-muted">{a.empty}</p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {donations.map((donation) => (
            <li key={donation.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div className="min-w-0">
                <p className="font-medium break-words text-foreground">{donation.donor_name ?? t.donate.anonymous}</p>
                <p className="text-sm text-muted tabular-nums">
                  {formatDonationAmount(donation.amount, donation.currency, locale)} · {formatDonationDate(donation.donated_on, locale)}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Link href={`/administracion/donaciones/${donation.id}`} className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-accent hover:underline">
                  {a.edit}
                </Link>
                <DeleteDonationButton id={donation.id} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
