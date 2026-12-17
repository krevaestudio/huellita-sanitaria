"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { safeNextPath } from "@/lib/auth/next-path";

// The `next` query parameter (e.g. an invite link) survives sign-in, sign-up and the links
// between them. Search params are request data, so both read them behind Suspense
// (required by `cacheComponents`); the server actions validate the value again.

function useNextPath(): string | null {
  const next = safeNextPath(useSearchParams().get("next"));
  return next === "/" ? null : next;
}

/** Hidden `next` field for the sign-in and sign-up forms. */
export function NextField() {
  return (
    <Suspense fallback={null}>
      <NextInput />
    </Suspense>
  );
}

function NextInput() {
  const next = useNextPath();
  return next ? <input type="hidden" name="next" value={next} /> : null;
}

type AuthLinkProps = { href: "/iniciar-sesion" | "/crear-cuenta"; className: string; children: ReactNode };

/** Link between the sign-in and sign-up pages that keeps the `next` parameter. */
export function AuthLink(props: AuthLinkProps) {
  return (
    <Suspense fallback={<Link href={props.href} className={props.className}>{props.children}</Link>}>
      <AuthLinkWithNext {...props} />
    </Suspense>
  );
}

function AuthLinkWithNext({ href, className, children }: AuthLinkProps) {
  const next = useNextPath();
  return (
    <Link href={next ? `${href}?next=${encodeURIComponent(next)}` : href} className={className}>
      {children}
    </Link>
  );
}
