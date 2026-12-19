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
import { PawSprite } from "@/app/inicio/paw";
import { bannerSource } from "./banner";
import { ShelterBand } from "./band";

const s = t.shelterPage;

/**
 * Frame of the public pages of shelters: the landing's dark look, no session and no menu of the
 * app. Each page renders its own header (it needs the shelter), then the invitation for other
 * shelters and the footer come here.
 */
export function ShelterShell({ children }: { children: ReactNode }) {
  return (
    <div className="shelter-public flex flex-1 flex-col overflow-x-clip">
      <PawSprite />
      <main className="flex flex-1 flex-col">
        <Suspense fallback={<p className="p-8 text-center text-muted">{t.dashboard.loading}</p>}>{children}</Suspense>
        <ShelterBand />
      </main>
      <footer className="border-t border-surface-muted">
        <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-x-8 gap-y-4 px-4 py-7 text-sm text-muted sm:px-6">
          <div className="flex items-center gap-3.5">
            <Image src="/ico.png" alt="" width={36} height={36} className="rounded-[9px]" />
            <p>{fill(s.madeWith, { app: t.appName })}</p>
          </div>
          <div className="flex flex-wrap gap-x-5">
            <Link className="navlink" href={platformAddress("/")}>
              {s.footer.project}
            </Link>
            <Link className="navlink" href={platformAddress("/iniciar-sesion")}>
              {s.footer.login}
            </Link>
            <Link className="navlink" href={platformAddress("/crear-cuenta")}>
              {s.footer.signup}
            </Link>
          </div>
        </div>
      </footer>
    </div>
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
