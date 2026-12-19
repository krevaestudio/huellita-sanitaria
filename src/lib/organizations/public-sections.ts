/** Anchors of the sections of a shelter's public page, in page order. */
export const SHELTER_SECTIONS = ["animales", "adoptar", "donar", "contacto"] as const;

export type ShelterSection = (typeof SHELTER_SECTIONS)[number];

/** Whether a part of the page shows what the shelter loaded, or a placeholder for what it did not. */
export type Fill = "real" | "placeholder";

export type HeroAction = "donate" | "whatsapp" | "adopt";

type PageData = {
  description: string | null;
  whatsapp: string | null;
  instagram: string | null;
  address: string | null;
  hasDonation: boolean;
  /** How many animals the page shows, or `"error"` when they could not be loaded. */
  animals: number | "error";
};

const filled = (value: string | null): Fill => (value?.trim() ? "real" : "placeholder");

/**
 * What each part of a shelter's page shows. Every section and every link is always there: what the
 * shelter did not complete gets a placeholder instead of being left out.
 */
export function shelterPageContent(page: PageData) {
  const donation: Fill = page.hasDonation ? "real" : "placeholder";
  const whatsapp = filled(page.whatsapp);
  const heroActions: HeroAction[] = [
    ...(page.hasDonation ? (["donate"] as const) : []),
    ...(whatsapp === "real" ? (["whatsapp"] as const) : []),
  ];
  return {
    sections: [...SHELTER_SECTIONS],
    description: filled(page.description),
    animals: page.animals === "error" ? ("error" as const) : page.animals > 0 ? ("real" as const) : ("placeholder" as const),
    donation,
    /** Donar is a prominent button when it leads to a donation method, a plain link otherwise. */
    donateNav: page.hasDonation ? ("button" as const) : ("link" as const),
    contact: { whatsapp, instagram: filled(page.instagram), address: filled(page.address) },
    /** Buttons of the hero: Cómo adoptar only stands in when there is nothing else to offer. */
    heroActions: heroActions.length > 0 ? heroActions : (["adopt"] as HeroAction[]),
  };
}
