import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Paw } from "@/app/inicio/paw";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { platformAddress } from "@/lib/organizations/public-address";

const b = t.shelterPage.band;

/** Invitation for other shelters and rescuers to make their own page. */
export function ShelterBand() {
  return (
    <section aria-labelledby="shelter-band-title" className="mx-auto w-full max-w-content px-4 pb-20 sm:px-6 sm:pb-26">
      <div className="relative overflow-hidden rounded-xl border border-amber-800 bg-amber-300/5 px-6 py-10 sm:px-10">
        <Paw size={28} fill="#fcd34d" className="absolute right-[6%] bottom-7 rotate-30 opacity-25" />
        <Paw size={22} fill="#fcd34d" className="absolute right-[10%] bottom-16 rotate-15 opacity-20" />
        <div className="relative flex flex-wrap items-center justify-between gap-x-12 gap-y-6">
          <div className="min-w-0 flex-[1_1_420px]">
            <h2 id="shelter-band-title" className="text-2xl leading-tight font-bold tracking-tight text-foreground sm:text-[1.75rem]">
              <span>{b.titleStart}</span>
              <span className="text-amber-300">{b.titleAccent}</span>
            </h2>
            <p className="mt-2.5 leading-relaxed text-muted">{fill(b.body, { app: t.appName })}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link className="btn btn-ghost" href={platformAddress("/")}>
              {fill(b.project, { app: t.appName })}
            </Link>
            <Link className="btn bg-amber-300 text-[#0b1120] hover:bg-amber-200" href={platformAddress("/crear-cuenta")}>
              {b.create}
              <ArrowRight aria-hidden="true" focusable="false" size={18} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
