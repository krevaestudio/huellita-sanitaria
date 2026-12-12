import Image from "next/image";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { NavLinks } from "./nav-links";
import { PetMenu } from "./pet-menu";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-border bg-surface text-foreground">
        {/* One row that never wraps: the app name gives way (truncates, then hides) before the pet menu does. */}
        <div className="mx-auto flex max-w-content items-center justify-between gap-3 px-4 py-2">
          <Link
            href="/"
            className="flex min-h-11 min-w-0 items-center gap-2 rounded-md text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-lg"
          >
            <Image src="/ico.png" alt="" width={32} height={32} className="shrink-0 rounded-lg" priority />
            <span className="truncate max-[339px]:sr-only">{t.appName}</span>
          </Link>
          <PetMenu />
        </div>
        {/* Section nav: its own row from `md` up; below `md` NavLinks is a fixed bottom tab bar. */}
        <div className="md:mx-auto md:max-w-content md:px-4 md:pb-2">
          <NavLinks />
        </div>
      </header>
      {/* Bottom padding clears the fixed mobile tab bar (and the iPhone home indicator). */}
      <main className="mx-auto w-full max-w-content flex-1 px-4 pt-6 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-6">{children}</main>
    </div>
  );
}
