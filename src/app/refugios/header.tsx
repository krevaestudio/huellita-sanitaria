import Link from "next/link";
import { t } from "@/lib/i18n";
import { profileAddress } from "@/lib/organizations/public-address";
import type { ShelterSection } from "@/lib/organizations/public-sections";

const n = t.shelterPage.nav;
const labels: Record<ShelterSection, string> = { animales: n.animals, donar: n.donate, contacto: n.contact };

/** Header of a shelter's public pages: its name, linking to its page, and links to the sections of the page. */
export function ShelterHeader({ name, slug, sections = [] }: { name: string; slug: string; sections?: ShelterSection[] }) {
  return (
    <header className="border-b border-border bg-surface text-foreground">
      <div className="mx-auto flex max-w-content flex-wrap items-center gap-x-7 gap-y-1 px-4 py-2">
        <Link
          href={profileAddress(slug)}
          className="mr-auto inline-flex min-h-11 min-w-0 items-center rounded-md text-lg font-semibold break-words focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {name}
        </Link>
        {sections.length > 0 && (
          <nav aria-label={n.label}>
            <ul className="flex flex-wrap gap-x-6">
              {sections.map((section) => (
                <li key={section}>
                  <a href={`#${section}`} className="inline-flex min-h-11 items-center font-medium text-muted hover:text-foreground">
                    {labels[section]}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}
