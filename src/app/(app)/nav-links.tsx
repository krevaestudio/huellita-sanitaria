"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { t } from "@/lib/i18n";

const NAV_ITEMS = [
  { href: "/", label: t.nav.dashboard },
  { href: "/documentos", label: t.nav.documents },
  { href: "/medicacion", label: t.nav.medications },
  { href: "/estudios", label: t.nav.studies },
] as const;

function isActive(pathname: string | null, href: string) {
  if (pathname === null) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Main sections as four equal, full-height tap targets with an active state.
 * Below `md` it is a fixed bottom tab bar (thumb reach, safe-area aware); from
 * `md` up it is its own row under the header bar. The pathname is request data, so it streams in behind a Suspense boundary
 * (required by `cacheComponents`); the fallback is the same nav without highlight.
 */
export function NavLinks() {
  return (
    <Suspense fallback={<NavList pathname={null} />}>
      <ActiveNavList />
    </Suspense>
  );
}

function ActiveNavList() {
  return <NavList pathname={usePathname()} />;
}

function NavList({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label={t.nav.label}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:static md:z-auto md:w-full md:border-0 md:bg-transparent md:pb-0"
    >
      <div className="mx-auto grid max-w-content grid-cols-4 gap-1 px-2 py-1 text-sm md:px-0 md:py-0">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center justify-center rounded-md px-1 py-3 text-center focus-visible:outline-2 focus-visible:outline-ring ${
                active
                  ? "bg-surface-muted font-medium text-foreground"
                  : "text-muted hover:bg-surface-muted hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
