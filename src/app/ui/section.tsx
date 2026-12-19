import type { ReactNode } from "react";

/** Small label above a section title, with a short rule before it. Shared by the landing and the shelters' pages. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 text-sm font-semibold tracking-widest text-accent uppercase">
      <span aria-hidden="true" className="h-0.5 w-7 bg-accent" />
      {children}
    </p>
  );
}

/** A title whose last words stand out in the accent color. */
export function Heading({ start, accent }: { start: string; accent: string }) {
  return (
    <>
      {start}
      <span className="text-accent">{accent}</span>
    </>
  );
}
