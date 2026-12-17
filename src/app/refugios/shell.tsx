import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { BANNER_HEIGHT, BANNER_WIDTH } from "@/lib/organizations/profile";
import { platformAddress } from "@/lib/organizations/public-address";
import type { PublicProfile } from "@/lib/organizations/public-profile";
import { inviteOrigin } from "@/lib/pets/invites";
import { bannerSource } from "./banner";

const s = t.shelterPage;

/** Frame of the public pages of shelters: no session and no menu, only a line about the project. */
export function ShelterShell({ children }: { children: ReactNode }) {
  return (
    <>
      <main className="flex flex-1 flex-col">
        <Suspense fallback={<p className="p-8 text-center text-muted">{t.dashboard.loading}</p>}>{children}</Suspense>
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-content flex-wrap items-center gap-x-4 gap-y-1 px-4 py-5 text-sm text-muted">
          <Image src="/ico.png" alt="" width={36} height={36} className="rounded-lg" />
          <p>{fill(s.madeWith, { app: t.appName })}</p>
          <Link href={platformAddress("/acerca-de")} className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
            {fill(s.about, { app: t.appName })}
          </Link>
        </div>
      </footer>
    </>
  );
}

export function ShelterMessage({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div role="alert" className="mx-auto w-full max-w-content space-y-2 px-4 py-16 text-center">
      {title && <h1 className="text-2xl font-semibold text-foreground">{title}</h1>}
      <p className="text-muted">{children}</p>
    </div>
  );
}

/** Title, description and image of the preview that WhatsApp or Instagram show for a shared link. */
export async function shelterMetadata(
  profile: PublicProfile | null | "error",
  address: string,
  title: (name: string) => string,
): Promise<Metadata> {
  // A failure to load says nothing about the page: it must not be remembered as missing.
  if (profile === "error") return { title: t.appName };
  if (!profile) return { title: s.notFoundTitle, robots: { index: false } };
  const description = profile.description ?? fill(s.description, { name: profile.name });
  const origin = inviteOrigin(process.env.NEXT_PUBLIC_SITE_URL, await headers());
  return {
    title: `${title(profile.name)} · ${t.appName}`,
    description,
    ...(origin && {
      metadataBase: new URL(origin),
      // The same page also answers at /refugios/<slug> when shelters have subdomains.
      alternates: { canonical: address },
      openGraph: {
        title: title(profile.name),
        description,
        url: address,
        siteName: t.appName,
        images: [{ url: bannerSource(profile.banner_path), width: BANNER_WIDTH, height: BANNER_HEIGHT }],
      },
      twitter: { card: "summary_large_image" },
    }),
  };
}
