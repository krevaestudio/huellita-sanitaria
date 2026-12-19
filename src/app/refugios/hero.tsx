import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { whatsappUrl } from "@/lib/organizations/profile";
import type { shelterPageContent } from "@/lib/organizations/public-sections";
import { OrganizationBanner } from "./banner";

const s = t.shelterPage;
const outlineButtonClass = "btn border-2 border-accent text-accent hover:bg-accent/10 hover:text-accent-hover";

type Props = {
  name: string;
  description: string | null;
  whatsapp: string | null;
  bannerPath: string | null;
  content: ReturnType<typeof shelterPageContent>;
};

/** Opening of a shelter's page: its banner from edge to edge, then what it is and what to do next. */
export function ShelterHero({ name, description, whatsapp, bannerPath, content }: Props) {
  return (
    <section id="inicio">
      <OrganizationBanner path={bannerPath} className="mx-auto block aspect-[3/1] w-full max-w-375 2xl:rounded-b-3xl" />
      <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-x-12 gap-y-6 px-4 py-10 sm:px-6 sm:py-12">
        <div className="min-w-0 flex-[1_1_28rem]">
          <h1 className="text-[2.75rem] leading-none font-extrabold tracking-tight text-balance break-words text-foreground sm:text-6xl lg:text-7xl">
            {name}
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed break-words whitespace-pre-line text-muted sm:text-xl">
            {content.description === "real" ? description : fill(s.hero.placeholder, { name })}
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
          {content.heroActions.map((action) => {
            if (action === "donate") {
              return (
                <a key={action} className="btn btn-primary min-h-13! px-7!" href="#donar">
                  {s.donate}
                </a>
              );
            }
            if (action === "whatsapp" && whatsapp) {
              return (
                <a key={action} className={`${outlineButtonClass} min-h-13! px-7!`} href={whatsappUrl(whatsapp)} target="_blank" rel="noopener noreferrer nofollow">
                  {s.hero.whatsapp}
                  <span className="sr-only">{t.about.links.newTab}</span>
                </a>
              );
            }
            if (action === "adopt") {
              return (
                <a key={action} className={`${outlineButtonClass} min-h-13! px-7!`} href="#adoptar">
                  {s.hero.adopt}
                </a>
              );
            }
            return null;
          })}
        </div>
      </div>
    </section>
  );
}
