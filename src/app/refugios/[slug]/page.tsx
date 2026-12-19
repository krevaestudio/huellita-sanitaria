import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { t } from "@/lib/i18n";
import { describeDonationLink } from "@/lib/organizations/donation-link";
import { profileAddress } from "@/lib/organizations/public-address";
import { loadPublicAnimals, loadPublicProfile } from "@/lib/organizations/public-profile";
import { shelterPageContent } from "@/lib/organizations/public-sections";
import { AdoptSection } from "../adopt";
import { ContactSection } from "../contact";
import { DonationBlock } from "../donation-block";
import { GhostAnimals, GhostDonation } from "../ghosts";
import { ShelterHeader } from "../header";
import { ShelterHero } from "../hero";
import { Eyebrow, Heading } from "@/app/ui/section";
import { ShelterMessage, ShelterShell, shelterMetadata } from "../shell";
import { Animals } from "./animals";

const s = t.shelterPage;

type Props = PageProps<"/refugios/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return shelterMetadata(await loadPublicProfile(slug), profileAddress(slug), (name) => name);
}

/** Public page of a shelter or rescuer (see PUBLIC_PATHS in the proxy). Its admins publish it. */
export default function ShelterPage({ params }: Props) {
  return (
    <ShelterShell>
      <Shelter params={params} />
    </ShelterShell>
  );
}

async function Shelter({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const [shelter, animals] = await Promise.all([loadPublicProfile(slug), loadPublicAnimals(slug)]);
  if (shelter === "error") return <ShelterMessage>{s.loadError}</ShelterMessage>;
  if (!shelter) notFound();
  const donation = describeDonationLink(shelter.donation_link);
  const { whatsapp, instagram, address } = shelter;
  const content = shelterPageContent({
    description: shelter.description,
    whatsapp,
    instagram,
    address,
    hasDonation: Boolean(donation),
    animals: animals === "error" ? "error" : animals.length,
  });

  return (
    <>
      <ShelterHeader name={shelter.name} slug={slug} donateNav={content.donateNav} />
      <ShelterHero name={shelter.name} description={shelter.description} whatsapp={whatsapp} bannerPath={shelter.banner_path} content={content} />

      {content.animals === "real" && animals !== "error" ? (
        <Animals animals={animals} shelter={{ name: shelter.name, whatsapp, instagram }} />
      ) : (
        <section id="animales" aria-labelledby="animals-title" className="mx-auto w-full max-w-content px-4 py-20 sm:px-6 sm:py-26">
          <Eyebrow>{s.nav.animals}</Eyebrow>
          <h2 id="animals-title" className="mt-3.5 text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-[2.625rem]">
            <Heading start={s.animals.titleStart} accent={s.animals.titleAccent} />
          </h2>
          {content.animals === "error" ? (
            <p role="alert" className="mt-8 text-muted">
              {s.animals.loadError}
            </p>
          ) : (
            <GhostAnimals name={shelter.name} />
          )}
        </section>
      )}

      <AdoptSection />

      <section id="donar" aria-labelledby="donate-title" className="mx-auto w-full max-w-content px-4 pt-20 sm:px-6 sm:pt-26">
        {donation ? <DonationBlock name={shelter.name} slug={slug} donation={donation} heading="h2" titleId="donate-title" /> : <GhostDonation name={shelter.name} />}
      </section>

      <ContactSection whatsapp={whatsapp} instagram={instagram} address={address} content={content.contact} />
    </>
  );
}
