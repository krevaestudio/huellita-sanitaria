import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isUuid } from "@/lib/documents/metadata";
import { DONATION_COLUMNS } from "@/lib/donations/data";
import { t } from "@/lib/i18n";
import { todayIn } from "@/lib/medications/dates";
import { errorSummary } from "@/lib/security/log";
import { ActionForm } from "../../../medicacion/action-form";
import { backLinkClass } from "../../../styles";
import { updateDonation } from "../actions";
import { requirePlatformAdmin } from "../admin";
import { DonationFields } from "../fields";

const a = t.adminDonations;

export default function EditDonationPage({ params }: PageProps<"/administracion/donaciones/[id]">) {
  return (
    <section className="mx-auto max-w-xl space-y-4">
      <Link href="/administracion/donaciones" className={backLinkClass}>
        ← {a.back}
      </Link>
      <Suspense fallback={<p className="text-muted">{t.dashboard.loading}</p>}>
        <EditDonation params={params} />
      </Suspense>
    </section>
  );
}

async function EditDonation({ params }: Pick<PageProps<"/administracion/donaciones/[id]">, "params">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const supabase = await requirePlatformAdmin(`/administracion/donaciones/${id}`);

  const { data: donation, error } = await supabase.from("donations").select(DONATION_COLUMNS).eq("id", id).maybeSingle();
  if (error) {
    console.error("Failed to load donation", id, errorSummary(error));
    return <p role="alert" className="text-danger">{t.donate.loadError}</p>;
  }
  if (!donation) notFound();

  return (
    <>
      <h1 className="text-2xl font-semibold text-foreground">{a.editTitle}</h1>
      <ActionForm action={updateDonation.bind(null, id)} submitLabel={a.save} pendingLabel={a.saving}>
        <DonationFields donation={donation} today={todayIn(new Date())} />
      </ActionForm>
    </>
  );
}
