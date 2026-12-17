import { ExternalLink } from "lucide-react";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import type { DonationLinkView } from "@/lib/organizations/donation-link";
import { donationAddress } from "@/lib/organizations/public-address";
import { primaryButtonClass, secondaryButtonClass } from "../(app)/styles";
import { CopyButton } from "./copy-button";

const s = t.shelterPage;

/** How to donate to one organization: a button to its link, or its bank alias to copy. */
export function DonationCard({ donation, slug }: { donation: DonationLinkView; slug: string }) {
  return (
    <div className="space-y-4 rounded-2xl border border-border bg-surface p-5 text-foreground sm:p-6">
      {donation.kind === "link" ? (
        <a
          href={donation.href}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className={`${primaryButtonClass} min-h-12 w-full gap-2 text-center`}
        >
          <span className="min-w-0 break-words">{fill(s.donateLink, { site: new URL(donation.href).hostname })}</span>
          <ExternalLink aria-hidden focusable="false" size={16} className="shrink-0" />
          <span className="sr-only">{t.about.links.newTab}</span>
        </a>
      ) : (
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted">{s.alias}</p>
          <p className="text-xl font-semibold break-all sm:text-2xl">{donation.text}</p>
          <CopyButton label={s.copyAlias} copied={s.aliasCopied} text={donation.text} className={`${primaryButtonClass} min-h-11`} />
        </div>
      )}
      <CopyButton label={s.share} copied={s.linkCopied} address={donationAddress(slug)} className={`${secondaryButtonClass} min-h-11`} />
    </div>
  );
}
