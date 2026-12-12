import Image from "next/image";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { signOut } from "../actions";
import { NavLinks } from "./nav-links";
import { PetSwitcher } from "./pet-switcher";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-border bg-surface text-foreground">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 text-lg font-semibold">
            <Image src="/ico.png" alt="" width={32} height={32} className="rounded-lg" priority />
            {t.appName}
          </Link>
          <PetSwitcher />
          <form action={signOut}>
            <button
              type="submit"
              className="min-h-11 rounded-md px-3 py-2 text-sm text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              {t.auth.signOut}
            </button>
          </form>
          <NavLinks />
        </div>
      </header>
      {/* Bottom padding clears the fixed mobile tab bar (and the iPhone home indicator). */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-6 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-6">{children}</main>
    </div>
  );
}
