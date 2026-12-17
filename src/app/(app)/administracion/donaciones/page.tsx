import Link from "next/link";
import { Suspense } from "react";
import { locale, t } from "@/lib/i18n";
import { listDonations } from "@/lib/donations/data";
import { formatDonationAmount, formatDonationDate } from "@/lib/donations/donation";
import { todayIn } from "@/lib/medications/dates";
import { ActionForm } from "../../medicacion/action-form";
import { detailsBodyClass, detailsClass, summaryClass } from "../../styles";
import { addDonation } from "./actions";
import { requirePlatformAdmin } from "./admin";
import { DeleteDonationButton } from "./delete-button";
import { DonationFields } from "./fields";

const a = t.adminDonations;

/** Platform admins enter the donations shown on the public /donar page. */
export default function AdminDonationsPage() {
  return (
    <section className="mx-auto max-w-xl space-y-4">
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
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-foreground">{a.title}</h1>
        <p className="text-sm text-muted">{a.intro}</p>
        <Link href="/donar" className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
          {a.publicPage}
        </Link>
      </header>

      <details className={detailsClass} open={donations?.length === 0}>
        <summary className={summaryClass}>{a.addTitle}</summary>
        <div className={detailsBodyClass}>
          <ActionForm action={addDonation} submitLabel={a.add} pendingLabel={a.adding} resetOnSuccess>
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
