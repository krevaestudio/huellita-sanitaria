import Image from "next/image";
import { Heart } from "lucide-react";
import { MobileMenu } from "@/app/inicio/mobile-menu";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { platformAddress, profileAddress } from "@/lib/organizations/public-address";
import type { shelterPageContent } from "@/lib/organizations/public-sections";

const n = t.shelterPage.nav;

type Props = {
  name: string;
  slug: string;
  /** How Donar is offered: a button when there is a donation method, a plain link otherwise. */
  donateNav: ReturnType<typeof shelterPageContent>["donateNav"];
  /** False on pages other than the shelter's own: the links then lead back to its sections. */
  onShelterPage?: boolean;
};

/** Header of a shelter's public pages: the project's logo, the shelter's name and links to the sections of its page. */
export function ShelterHeader({ name, slug, donateNav, onShelterPage = true }: Props) {
  const page = onShelterPage ? "" : profileAddress(slug);
  const sections = {
    animals: { href: `${page}#animales`, label: n.animals },
    adopt: { href: `${page}#adoptar`, label: n.adopt },
    donate: { href: `${page}#donar`, label: n.donate },
    contact: { href: `${page}#contacto`, label: n.contact },
  };
  return (
    <header className="sticky top-0 z-20 border-b border-accent/15 bg-background">
      <nav aria-label={n.label} className="mx-auto flex max-w-content items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <a href={`${page}#inicio`} className="flex min-h-11 min-w-0 items-center gap-3 text-foreground no-underline">
          <Image src="/ico.png" alt="" width={40} height={40} className="shrink-0 rounded-[10px]" priority />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="text-lg font-bold break-words">{name}</span>
            <span className="text-[13px] text-muted">{fill(n.inApp, { app: t.appName })}</span>
          </span>
        </a>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <div className="hidden items-center gap-5 lg:flex">
            <a className="navlink" href={sections.animals.href}>
              {sections.animals.label}
            </a>
            <a className="navlink" href={sections.adopt.href}>
              {sections.adopt.label}
            </a>
            <a className="navlink" href={sections.contact.href}>
              {sections.contact.label}
            </a>
            {donateNav === "button" ? (
              <a className="btn btn-sm btn-primary" href={sections.donate.href}>
                <Heart aria-hidden="true" focusable="false" size={17} />
                {sections.donate.label}
              </a>
            ) : (
              <a className="navlink" href={sections.donate.href}>
                {sections.donate.label}
              </a>
            )}
          </div>
          <MobileMenu
            links={[sections.animals, sections.adopt, sections.donate, sections.contact]}
            extraLinks={[
              { href: platformAddress("/"), label: fill(n.project, { app: t.appName }) },
              { href: platformAddress("/iniciar-sesion"), label: n.login },
            ]}
            openLabel={t.landing.nav.openMenu}
            closeLabel={t.landing.nav.closeMenu}
          />
        </div>
      </nav>
    </header>
  );
}
