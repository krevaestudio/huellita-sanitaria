/** Anchors of the sections of a shelter's public page, in page order. */
const SECTIONS = ["animales", "donar", "contacto"] as const;

export type ShelterSection = (typeof SECTIONS)[number];

/** Sections the page header links to: only those the page shows. */
export function shelterSections(page: { animals: boolean; donation: boolean; contact: boolean }): ShelterSection[] {
  const shown: Record<ShelterSection, boolean> = { animales: page.animals, donar: page.donation, contacto: page.contact };
  return SECTIONS.filter((section) => shown[section]);
}
