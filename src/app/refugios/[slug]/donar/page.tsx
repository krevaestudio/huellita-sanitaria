import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { describeDonationLink } from "@/lib/organizations/donation-link";
import { donationAddress, profileAddress } from "@/lib/organizations/public-address";
import { loadPublicProfile } from "@/lib/organizations/public-profile";
import { OrganizationBanner } from "../../banner";
import { DonationBlock } from "../../donation-block";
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
      <article className="mx-auto w-full max-w-content space-y-8 px-4 py-10 sm:px-6 sm:py-16">
        <OrganizationBanner path={shelter.banner_path} className="aspect-[3/1] w-full rounded-xl border border-border sm:rounded-2xl" />
        <DonationBlock name={shelter.name} slug={slug} donation={donation} heading="h1" titleId="donate-title" />
        <p className="text-center">
          <Link href={profileAddress(slug)} className="btn btn-ghost">
            {fill(s.more, { name: shelter.name })}
          </Link>
        </p>
      </article>
    </>
  );
}
