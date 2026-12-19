import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ExternalLink, Heart } from "lucide-react";
import { locale, t } from "@/lib/i18n";
import { listDonations } from "@/lib/donations/data";
import { formatDonationAmount, formatDonationDate } from "@/lib/donations/donation";
import { donationsEnabled, resolveDonateCvu, resolveDonateHolder, resolveDonateUrl } from "@/lib/project";
import { createClient } from "@/lib/supabase/server";
import { CopyCvuButton } from "./copy-cvu-button";

const d = t.donate;

export const metadata: Metadata = {
  title: d.title,
};

// Literal reference so Next.js inlines the value at build time.
const donateUrl = resolveDonateUrl(process.env.NEXT_PUBLIC_DONATE_URL);
const donateCvu = resolveDonateCvu(process.env.NEXT_PUBLIC_DONATE_CVU);
const donateHolder = resolveDonateHolder(process.env.NEXT_PUBLIC_DONATE_HOLDER);

const linkClass =
  "-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/**
 * Public donations page: where the money goes and who donated. Open to everyone, signed in or not.
 * An installation with neither NEXT_PUBLIC_DONATE_CVU nor NEXT_PUBLIC_DONATE_URL has no donations, so the page does not exist.
 */
export default function DonatePage() {
  if (!donationsEnabled(donateCvu ?? undefined, donateUrl ?? undefined)) notFound();
  return (
    <main className="flex flex-1 items-start justify-center px-4 py-8 sm:py-12">
      <article className="w-full max-w-content rounded-2xl border border-border bg-surface p-6 text-foreground shadow-sm sm:p-10">
        <Link href="/acerca-de" className={linkClass}>
          <ArrowLeft aria-hidden focusable="false" size={16} />
          {t.about.back}
        </Link>
        <h1 className="mt-2 text-center text-2xl font-semibold text-balance">{d.title}</h1>
        <p className="mt-6 text-base leading-relaxed text-muted">{d.intro}</p>
        <ul className="mt-4 space-y-3">
          {d.split.map((part) => (
            <li key={part.percent} className="flex gap-3 rounded-xl border border-border p-4">
              <span className="shrink-0 text-xl font-semibold text-accent">{part.percent}</span>
              <span className="text-base leading-relaxed">{part.text}</span>
            </li>
          ))}
        </ul>
        {donateCvu && (
          <section aria-labelledby="donate-cvu-title" className="mt-6 rounded-xl border border-border p-4">
            <h2 id="donate-cvu-title" className="text-lg font-semibold">{d.cvuTitle}</h2>
            <dl className="mt-3 space-y-2 text-base">
              <div>
                <dt className="text-sm text-muted">{d.cvuLabel}</dt>
                <dd className="font-mono text-lg tracking-wide break-all">{donateCvu}</dd>
              </div>
              {donateHolder && (
                <div>
                  <dt className="text-sm text-muted">{d.holderLabel}</dt>
                  <dd>{donateHolder}</dd>
                </div>
              )}
            </dl>
            <CopyCvuButton cvu={donateCvu} />
          </section>
        )}
        {donateUrl && (
          <div className="mt-6 text-center">
            <a
              href={donateUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-6 py-2 font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Heart aria-hidden focusable="false" size={18} />
              {d.button}
              <ExternalLink aria-hidden focusable="false" size={14} />
              <span className="sr-only">{t.about.links.newTab}</span>
            </a>
          </div>
        )}

        <section className="mt-10">
          <h2 className="text-lg font-semibold">{d.donorsTitle}</h2>
          <p className="mt-1 text-sm text-muted">{d.donorsNote}</p>
          <Suspense fallback={<p className="mt-4 text-muted">{t.dashboard.loading}</p>}>
            <DonorList />
          </Suspense>
        </section>
      </article>
    </main>
  );
}

async function DonorList() {
  const supabase = await createClient();
  const donations = await listDonations(supabase);
  if (!donations) {
    return (
      <p role="alert" className="mt-4 text-danger">
        {d.loadError}
      </p>
    );
  }
  if (donations.length === 0) return <p className="mt-4 text-muted">{d.donorsEmpty}</p>;

  return (
    <table className="mt-4 w-full text-left text-sm">
      <thead className="text-muted">
        <tr>
          <th scope="col" className="py-2 font-medium">{d.columns.name}</th>
          <th scope="col" className="py-2 text-right font-medium">{d.columns.amount}</th>
          <th scope="col" className="py-2 text-right font-medium">{d.columns.date}</th>
        </tr>
      </thead>
      <tbody>
        {donations.map((donation) => (
          <tr key={donation.id} className="border-t border-border">
            <td className="py-2 break-words">{donation.donor_name ?? d.anonymous}</td>
            <td className="py-2 text-right whitespace-nowrap tabular-nums">
              {formatDonationAmount(donation.amount, donation.currency, locale)}
            </td>
            <td className="py-2 text-right whitespace-nowrap tabular-nums">{formatDonationDate(donation.donated_on, locale)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
