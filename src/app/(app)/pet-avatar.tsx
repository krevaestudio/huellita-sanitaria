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

type SpeciesOf = { species: string | null | undefined };

export function SpeciesIcon({ species, size }: SpeciesOf & { size: number }) {
  const Icon = ICONS[speciesIconName(species)];
  return <Icon aria-hidden focusable="false" size={size} strokeWidth={2} />;
}

/** Round avatar with the pet's species icon. Decorative: the pet's name sits next to it. */
export function PetAvatar({ species }: SpeciesOf) {
  return (
    <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent">
      <SpeciesIcon species={species} size={18} />
    </span>
  );
}
