import { Paw } from "@/app/inicio/paw";
import { Eyebrow, Heading } from "@/app/ui/section";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";

const s = t.shelterPage;
const dashed = "border border-dashed border-[#334155]";

/** A grey stripe standing where text will be. Decorative: the message next to it is the real text. */
function Bar({ className }: { className: string }) {
  return <span aria-hidden="true" className={`block rounded bg-surface-muted ${className}`} />;
}

/** What the animals section shows while the shelter has published none: a message and the shape of the cards to come. */
export function GhostAnimals({ name }: { name: string }) {
  return (
    <>
      <div className={`mt-10 flex flex-col items-center rounded-xl bg-surface/50 px-6 py-10 text-center ${dashed}`}>
        <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/12">
          <Paw size={30} />
        </span>
        <p className="mt-4 text-xl font-semibold text-foreground">{s.animals.empty.title}</p>
        <p className="mt-1.5 max-w-120 leading-relaxed text-muted">{fill(s.animals.empty.body, { name })}</p>
      </div>
      <ul aria-hidden="true" className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <li key={i} className={`flex-col overflow-hidden rounded-xl bg-surface/40 ${dashed} ${i === 0 ? "flex" : i === 1 ? "hidden sm:flex" : "hidden lg:flex"}`}>
            <div className="flex aspect-[4/3] items-center justify-center bg-accent/5">
              <Paw size={56} className="opacity-15" />
            </div>
            <div className="flex flex-col gap-3 p-5">
              <Bar className="h-5 w-1/2" />
              <Bar className="h-3 w-2/3" />
              <Bar className="h-3 w-full" />
              <Bar className="mt-3 h-11 w-full rounded-lg" />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/** The donation panel of a shelter that has not said how to donate. */
export function GhostDonation({ name }: { name: string }) {
  return (
    <div className={`relative overflow-hidden rounded-xl bg-surface/50 px-5 py-10 sm:px-12 sm:py-14 ${dashed}`}>
      <div className="flex flex-wrap items-center gap-x-16 gap-y-10">
        <div className="min-w-0 flex-[1_1_22rem]">
          <Eyebrow>{s.donations}</Eyebrow>
          <h2
            id="donate-title"
            className="mt-3.5 text-3xl leading-tight font-bold tracking-tight text-balance break-words text-foreground sm:text-[2.625rem]"
          >
            <Heading start={s.donateStart} accent={`${name}.`} />
          </h2>
          <p className="mt-4 text-lg font-semibold text-foreground">{s.noDonation.title}</p>
          <p className="mt-1.5 max-w-lg leading-relaxed text-muted">{fill(s.noDonation.body, { name })}</p>
        </div>
        <div aria-hidden="true" className={`flex min-w-0 flex-[1_1_24rem] flex-col gap-5 rounded-xl bg-background/60 p-5 sm:p-7 ${dashed}`}>
          <div className="flex flex-col gap-3">
            <Bar className="h-4 w-36" />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Bar className="h-8 w-48" />
              <Bar className="h-12 w-36 rounded-lg" />
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-border pt-5">
            <Bar className="h-4 w-44" />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Bar className="h-4 w-56" />
              <Bar className="h-12 w-36 rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
