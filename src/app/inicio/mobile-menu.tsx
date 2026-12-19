"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useId, useState } from "react";

type MobileMenuProps = {
  links: { href: string; label: string }[];
  /** Secondary links, listed after the section links and set apart from them. */
  extraLinks?: { href: string; label: string }[];
  openLabel: string;
  closeLabel: string;
};

/** Section links for screens where the header has no room for them (below `lg`). */
export function MobileMenu({ links, extraLinks, openLabel, closeLabel }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        className="btn btn-sm btn-ghost px-2.5"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? closeLabel : openLabel}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X aria-hidden="true" focusable="false" size={20} /> : <Menu aria-hidden="true" focusable="false" size={20} />}
      </button>
      <div id={panelId} hidden={!open} className="absolute inset-x-0 top-full border-b border-accent/15 bg-background">
        <ul className="mx-auto flex max-w-content list-none flex-col px-4 py-2 sm:px-6">
          {links.map((link) => (
            <li key={link.href}>
              <a className="navlink flex min-h-12 items-center" href={link.href} onClick={() => setOpen(false)}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        {extraLinks && extraLinks.length > 0 && (
          <ul className="mx-auto flex max-w-content list-none flex-col px-4 pt-1 pb-4 sm:px-6">
            {extraLinks.map((link) => (
              <li key={link.href}>
                <a className="navlink flex min-h-11 items-center" href={link.href} onClick={() => setOpen(false)}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
