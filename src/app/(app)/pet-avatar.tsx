import { Bird, Cat, Dog, PawPrint, Rabbit, Rat, Turtle, type LucideIcon } from "lucide-react";
import { speciesIconName, type SpeciesIconName } from "@/lib/pets/avatar";

const ICONS: Record<SpeciesIconName, LucideIcon> = {
  dog: Dog,
  cat: Cat,
  bird: Bird,
  rabbit: Rabbit,
  rat: Rat,
  turtle: Turtle,
  paw: PawPrint,
};

/** Round avatar with the pet's species icon. Decorative: the pet's name sits next to it. */
export function PetAvatar({ species }: { species: string | null | undefined }) {
  const Icon = ICONS[speciesIconName(species)];
  return (
    <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent">
      <Icon aria-hidden focusable="false" size={18} strokeWidth={2} />
    </span>
  );
}
