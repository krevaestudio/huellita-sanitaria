import { FileText, Pill, TestTube } from "lucide-react";
import { Paw } from "@/app/inicio/paw";
import { Eyebrow, Heading } from "@/app/ui/section";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";

const a = t.shelterPage.adopt;
const ROW_ICONS = [TestTube, Pill, FileText];

/** How an adoption works, with an example of the record the family receives. Every shelter shows it. */
export function AdoptSection() {
  return (
    <section id="adoptar" aria-labelledby="adopt-title" className="relative overflow-hidden bg-[#0f172a]">
      <svg width="100%" height="70" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true" className="absolute -top-px left-0 block">
        <path d="M0 0 H1440 V20 C 1100 70, 340 70, 0 20 Z" fill="#0b1120" />
      </svg>
      <Paw size={300} className="absolute -right-16 -bottom-14 rotate-18 opacity-5" />
      <div className="relative mx-auto flex max-w-content flex-wrap items-center gap-x-18 gap-y-12 px-4 pt-28 pb-24 sm:px-6 sm:pt-32 sm:pb-26">
        <div className="min-w-0 flex-[1_1_28rem]">
          <Eyebrow>{t.shelterPage.nav.adopt}</Eyebrow>
          <h2 id="adopt-title" className="mt-3.5 text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-[2.625rem]">
            <Heading start={a.titleStart} accent={a.titleAccent} />
          </h2>
          <ol className="mt-10 flex list-none flex-col gap-7 p-0">
            {a.steps.map((step, i) => (
              <li key={step.title} className="flex items-start gap-4 sm:gap-5">
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-accent bg-background text-lg font-extrabold text-accent sm:h-13 sm:w-13 sm:text-xl"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="mt-0.5 text-lg font-semibold text-foreground sm:mt-1 sm:text-xl">{step.title}</h3>
                  <p className="mt-1 leading-relaxed text-muted">{fill(step.body, { app: t.appName })}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div
          role="group"
          aria-label={a.example.label}
          className="min-w-0 flex-[1_1_24rem] rounded-2xl border border-[#2c3d58] bg-surface p-6 shadow-[0_24px_60px_rgba(0,0,0,0.35)] sm:p-7"
        >
          <div className="flex items-center gap-4 border-b border-border pb-5 sm:gap-4.5">
            <span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-accent/12 sm:h-20 sm:w-20">
              <Paw size={34} />
            </span>
            <div className="min-w-0 flex-1">
              <strong className="block text-xl leading-tight text-foreground sm:text-2xl">{a.example.title}</strong>
            </div>
            <span className="shrink-0 rounded-md border border-accent/45 bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent-hover">
              {a.example.badge}
            </span>
          </div>
          <dl className="m-0">
            {a.example.rows.map((row, i) => {
              const Icon = ROW_ICONS[i] ?? FileText;
              return (
                <div key={row.title} className={`flex gap-3.5 pt-4 ${i < a.example.rows.length - 1 ? "border-b border-border pb-4" : ""}`}>
                  <Icon aria-hidden="true" focusable="false" size={22} className="mt-0.5 shrink-0 text-accent" />
                  <div>
                    <dt className="font-semibold text-foreground">{row.title}</dt>
                    <dd className="m-0 text-muted">{row.body}</dd>
                  </div>
                </div>
              );
            })}
          </dl>
        </div>
      </div>
    </section>
  );
}
