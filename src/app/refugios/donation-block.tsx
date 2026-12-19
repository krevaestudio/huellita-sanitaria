import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import type { DonationLinkView } from "@/lib/organizations/donation-link";
import { Eyebrow, Heading } from "@/app/ui/section";
import { DonationCard } from "./donation-card";

const s = t.shelterPage;

type Props = { name: string; slug: string; donation: DonationLinkView; heading: "h1" | "h2"; titleId: string };

/** The dark panel that asks for donations: why, and how. Shared by the shelter's page and its donation page. */
export function DonationBlock({ name, slug, donation, heading: As, titleId }: Props) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-[#2c3d58] bg-surface px-5 py-10 sm:px-12 sm:py-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <svg width="480" height="480" viewBox="0 0 480 480" fill="none" className="absolute -bottom-50 -left-40">
          <circle cx="240" cy="240" r="230" stroke="#38bdf8" strokeOpacity="0.14" />
          <circle cx="240" cy="240" r="170" stroke="#38bdf8" strokeOpacity="0.1" />
          <circle cx="240" cy="240" r="110" stroke="#38bdf8" strokeOpacity="0.08" />
        </svg>
      </div>
      <div className="relative flex flex-wrap items-center gap-x-16 gap-y-10">
        <div className="min-w-0 flex-[1_1_22rem]">
          <Eyebrow>{s.donations}</Eyebrow>
          <As id={titleId} className="mt-3.5 text-3xl leading-tight font-bold tracking-tight text-balance break-words text-foreground sm:text-[2.625rem]">
            <Heading start={s.donateStart} accent={`${name}.`} />
          </As>
          <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-muted">{fill(s.donateBody, { name, app: t.appName })}</p>
        </div>
        <div className="min-w-0 flex-[1_1_24rem]">
          <DonationCard donation={donation} slug={slug} />
        </div>
      </div>
    </div>
  );
}
