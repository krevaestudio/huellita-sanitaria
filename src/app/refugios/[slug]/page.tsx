import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { describeDonationLink } from "@/lib/organizations/donation-link";
import { instagramUrl, whatsappUrl } from "@/lib/organizations/profile";
import { profileAddress } from "@/lib/organizations/public-address";
import { loadPublicAnimals, loadPublicProfile } from "@/lib/organizations/public-profile";
import { shelterPageContent } from "@/lib/organizations/public-sections";
import { DonationCard } from "../donation-card";
import { ShelterHeader } from "../header";
import { ShelterHero } from "../hero";
import { ShelterMessage, ShelterShell, shelterMetadata } from "../shell";
import { Animals } from "./animals";

const s = t.shelterPage;
const contactLinkClass = "inline-flex min-h-11 items-center text-lg font-medium break-all text-accent hover:underline";
const external = { target: "_blank", rel: "noopener noreferrer nofollow" };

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

      {animals === "error" ? (
        <ShelterMessage>{s.animals.loadError}</ShelterMessage>
      ) : (
        animals.length > 0 && <Animals animals={animals} shelter={{ name: shelter.name, whatsapp, instagram }} />
      )}

      {donation && (
        <section id="donar" aria-labelledby="donate-title" className="bg-accent text-on-accent">
          <div className="mx-auto grid max-w-content items-center gap-8 px-4 py-10 sm:py-14 md:grid-cols-2 md:gap-16">
            <div className="min-w-0">
              <h2 id="donate-title" className="text-3xl font-bold text-balance break-words">
                {fill(s.donateTitle, { name: shelter.name })}
              </h2>
              <p className="mt-3 text-lg leading-relaxed">{fill(s.donateBody, { name: shelter.name, app: t.appName })}</p>
            </div>
            <DonationCard donation={donation} slug={slug} />
          </div>
        </section>
      )}

      {Boolean(whatsapp || instagram || address) && (
        <section id="contacto" aria-labelledby="contact-title" className="mx-auto w-full max-w-content px-4 py-10 sm:py-14">
          <h2 id="contact-title" className="text-3xl font-bold text-foreground">
            {s.contactTitle}
          </h2>
          <dl className="mt-5 grid gap-x-10 gap-y-5 sm:grid-cols-3">
            {whatsapp && (
              <div>
                <dt className="text-sm font-semibold text-foreground">{s.whatsapp}</dt>
                <dd>
                  <a href={whatsappUrl(whatsapp)} {...external} className={contactLinkClass}>
                    {whatsapp}
                  </a>
                </dd>
              </div>
            )}
            {instagram && (
              <div>
                <dt className="text-sm font-semibold text-foreground">{s.instagram}</dt>
                <dd>
                  <a href={instagramUrl(instagram)} {...external} className={contactLinkClass}>
                    @{instagram}
                  </a>
                </dd>
              </div>
            )}
            {address && (
              <div>
                <dt className="text-sm font-semibold text-foreground">{s.address}</dt>
                <dd className="py-2 text-lg break-words text-foreground">{address}</dd>
              </div>
            )}
          </dl>
        </section>
      )}
    </>
  );
}
