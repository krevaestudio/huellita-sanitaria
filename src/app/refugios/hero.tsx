import { Heart, MessageCircle } from "lucide-react";
import { Paw } from "@/app/inicio/paw";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { whatsappUrl } from "@/lib/organizations/profile";
import type { shelterPageContent } from "@/lib/organizations/public-sections";
import { OrganizationBanner } from "./banner";

const s = t.shelterPage;
const PAW_COUNT = 14;

type Props = {
  name: string;
  description: string | null;
  whatsapp: string | null;
  bannerPath: string | null;
  content: ReturnType<typeof shelterPageContent>;
};

/** Opening of a shelter's page: what it is, what to do next, and its banner. */
export function ShelterHero({ name, description, whatsapp, bannerPath, content }: Props) {
  return (
    <section id="inicio" className="relative overflow-hidden">
      <div className="relative mx-auto max-w-content px-4 pt-11 pb-22 sm:px-6 sm:pt-20 sm:pb-28">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-7 h-10 sm:bottom-9">
          {Array.from({ length: PAW_COUNT }, (_, i) => (
            <span
              key={i}
              className="pawstep absolute"
              style={{ left: `${2 + 7 * i}%`, top: i % 2 === 0 ? 0 : 22, animationDelay: `${(0.35 * i).toFixed(2)}s` }}
            >
              <Paw size={24} className="block" style={{ transform: `rotate(${i % 2 === 0 ? 98 : 82}deg)` }} />
            </span>
          ))}
        </div>
        <div className="rise relative flex flex-wrap items-end justify-between gap-x-14 gap-y-8">
          <div className="min-w-0 flex-[1_1_32rem]">
            <p className="mb-5 inline-flex items-center gap-2 rounded-md border border-accent/35 bg-accent/10 py-1.5 pr-3.5 pl-2 text-[13px] font-medium text-accent-hover sm:text-sm">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent" />
              {s.hero.badge}
            </p>
            <h1 className="text-[2.75rem] leading-[1.05] font-extrabold tracking-tight text-balance break-words text-foreground sm:text-6xl sm:leading-[1.02]">
              {name}
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed break-words whitespace-pre-line text-muted sm:mt-6 sm:text-[19px]">
              {content.description === "real" ? description : fill(s.hero.placeholder, { name })}
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
            {content.heroActions.map((action) => {
              if (action === "donate") {
                return (
                  <a key={action} className="btn btn-primary" href="#donar">
                    <Heart aria-hidden="true" focusable="false" size={18} />
                    {s.donate}
                  </a>
                );
              }
              if (action === "whatsapp" && whatsapp) {
                return (
                  <a key={action} className="btn btn-ghost" href={whatsappUrl(whatsapp)} target="_blank" rel="noopener noreferrer nofollow">
                    <MessageCircle aria-hidden="true" focusable="false" size={18} />
                    {s.hero.whatsapp}
                    <span className="sr-only">{t.about.links.newTab}</span>
                  </a>
                );
              }
              if (action === "adopt") {
                return (
                  <a key={action} className="btn btn-ghost" href="#adoptar">
                    {s.hero.adopt}
                  </a>
                );
              }
              return null;
            })}
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-content px-4 sm:px-6">
        <OrganizationBanner path={bannerPath} className="aspect-[3/1] w-full rounded-xl border border-border sm:rounded-2xl" />
      </div>
    </section>
  );
}
