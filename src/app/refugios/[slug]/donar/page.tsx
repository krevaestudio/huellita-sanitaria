import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { describeDonationLink } from "@/lib/organizations/donation-link";
import { donationAddress, profileAddress } from "@/lib/organizations/public-address";
import { loadPublicProfile } from "@/lib/organizations/public-profile";
import { OrganizationBanner } from "../../banner";
import { DonationCard } from "../../donation-card";
import { ShelterHeader } from "../../header";
import { ShelterMessage, ShelterShell, shelterMetadata } from "../../shell";

const s = t.shelterPage;

type Props = PageProps<"/refugios/[slug]/donar">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const shelter = await loadPublicProfile(slug);
  // Without a donation link this page does not exist.
  const shown = shelter === "error" || shelter?.donation_link ? shelter : null;
  return shelterMetadata(shown, donationAddress(slug), (name) => fill(s.donateTitle, { name }));
}

/** The donation link of one shelter or rescuer: a short page to share. */
export default function ShelterDonationPage({ params }: Props) {
  return (
    <ShelterShell>
      <Donation params={params} />
    </ShelterShell>
  );
}

async function Donation({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const shelter = await loadPublicProfile(slug);
  if (shelter === "error") return <ShelterMessage>{s.loadError}</ShelterMessage>;
  const donation = describeDonationLink(shelter?.donation_link);
  if (!shelter || !donation) notFound();

  return (
    <>
      <ShelterHeader name={shelter.name} slug={slug} donateNav="button" onShelterPage={false} />
      <article className="mx-auto w-full max-w-content space-y-5 px-4 py-6 sm:py-10">
        <OrganizationBanner path={shelter.banner_path} className="aspect-[3/1] w-full rounded-2xl" />
        <h1 className="text-3xl font-bold tracking-tight text-balance break-words text-foreground">
          {fill(s.donateTitle, { name: shelter.name })}
        </h1>
        <p className="text-base leading-relaxed text-muted">{fill(s.donateBody, { name: shelter.name, app: t.appName })}</p>
        <DonationCard donation={donation} slug={slug} />
        <Link href={profileAddress(slug)} className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
          {fill(s.more, { name: shelter.name })}
        </Link>
      </article>
    </>
  );
}
