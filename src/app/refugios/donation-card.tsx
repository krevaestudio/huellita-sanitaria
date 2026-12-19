import { ExternalLink } from "lucide-react";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import type { DonationLinkView } from "@/lib/organizations/donation-link";
import { displayAddress, donationAddress } from "@/lib/organizations/public-address";
import { CopyButton } from "./copy-button";

const s = t.shelterPage;

/** How to donate to one organization: a button to its link, or its bank alias to copy, and the address to share. */
export function DonationCard({ donation, slug }: { donation: DonationLinkView; slug: string }) {
  const address = donationAddress(slug);
  // Without shelter subdomains the address is only a path: the copy button completes it, so it is not shown.
  const shown = /^https?:\/\//.test(address) ? displayAddress(address) : null;
  return (
    <div className="flex min-w-0 flex-col gap-5 rounded-xl border border-border bg-background p-5 text-foreground sm:p-7">
      {donation.kind === "link" ? (
        <a href={donation.href} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-primary w-full text-center">
          <span className="min-w-0 break-words">{fill(s.donateLink, { site: new URL(donation.href).hostname })}</span>
          <ExternalLink aria-hidden focusable="false" size={16} className="shrink-0" />
          <span className="sr-only">{t.about.links.newTab}</span>
        </a>
      ) : (
        <div>
          <p className="font-semibold text-slate-300">{s.alias}</p>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 text-2xl leading-tight font-bold break-all text-foreground sm:text-3xl">{donation.text}</p>
            <CopyButton label={s.copyAlias} copied={s.aliasCopied} text={donation.text} className="btn btn-primary min-w-36" />
          </div>
        </div>
      )}
      <div className="border-t border-border pt-5">
        <p className="font-semibold text-slate-300">{s.shareTitle}</p>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
          {shown && <p className="min-w-0 flex-[1_1_12rem] break-all text-muted">{shown}</p>}
          <CopyButton label={s.share} copied={s.linkCopied} address={address} className="btn btn-ghost min-w-36" />
        </div>
      </div>
    </div>
  );
}
