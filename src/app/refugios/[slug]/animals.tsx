"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { t } from "@/lib/i18n";
import { intlLocale } from "@/lib/i18n/intl";
import { fill } from "@/lib/medications/text";
import { instagramUrl, whatsappUrl } from "@/lib/organizations/profile";
import { MAX_PUBLIC_ANIMALS, describeAnimal, speciesShown, type PublicAnimal } from "@/lib/organizations/public-animals";
import type { PublicProfile } from "@/lib/organizations/public-profile";
import type { Species } from "@/lib/pets/species";
import { accentOutlineButtonClass, secondaryButtonClass } from "../../(app)/styles";
import { AnimalPhoto } from "../animal-photo";

const a = t.shelterPage.animals;
/** Shown before asking for the rest, so the page stays short. */
const FIRST_ANIMALS = 6;

type Shelter = Pick<PublicProfile, "name" | "whatsapp" | "instagram">;

export function Animals({ animals, shelter }: { animals: PublicAnimal[]; shelter: Shelter }) {
  const [species, setSpecies] = useState<Species | null>(null);
  const [expanded, setExpanded] = useState(false);
  const options = speciesShown(animals);
  const matches = species ? animals.filter((animal) => animal.species === species) : animals;
  const shown = expanded ? matches : matches.slice(0, FIRST_ANIMALS);
  const foster = animals.filter((animal) => animal.shelter_status === "foster").length;
  const counts = fill(foster > 0 ? a.availableAndFoster : a.available, { count: animals.length - foster, foster });

  return (
    <section id="animales" aria-labelledby="animals-title" className="mx-auto w-full max-w-content px-4 py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div>
          <h2 id="animals-title" className="text-3xl font-bold text-foreground">
            {a.title}
          </h2>
          <p className="mt-2 text-muted">
            {counts} {animals.length === MAX_PUBLIC_ANIMALS && fill(a.limited, { count: MAX_PUBLIC_ANIMALS })}
          </p>
        </div>
        {options.length > 1 && (
          <div role="group" aria-label={a.filterLabel} className="flex flex-wrap gap-2">
            {[null, ...options].map((option) => (
              <button
                key={option ?? "all"}
                type="button"
                aria-pressed={species === option}
                onClick={() => setSpecies(option)}
                className={`min-h-11 cursor-pointer rounded-full border px-4 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                  species === option
                    ? "border-accent bg-accent text-on-accent"
                    : "border-border bg-surface text-muted hover:bg-surface-muted hover:text-foreground"
                }`}
              >
                {option ? a.plurals[option] : a.all}
              </button>
            ))}
          </div>
        )}
      </div>
      <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((animal) => (
          // The animals come without an id and the list never changes: its position identifies each one.
          <AnimalCard key={animals.indexOf(animal)} animal={animal} shelter={shelter} />
        ))}
      </ul>
      {shown.length < matches.length && (
        <button type="button" onClick={() => setExpanded(true)} className={`${secondaryButtonClass} mt-6 min-h-11 cursor-pointer`}>
          {fill(a.more, { count: matches.length })}
        </button>
      )}
    </section>
  );
}

function AnimalCard({ animal, shelter }: { animal: PublicAnimal; shelter: Shelter }) {
  const contact = shelter.whatsapp
    ? whatsappUrl(shelter.whatsapp, fill(a.askMessage, { name: animal.name, shelter: shelter.name }))
    : shelter.instagram && instagramUrl(shelter.instagram);
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface">
      <AnimalPhoto animal={animal} path={animal.photo_path} />
      <div className="flex flex-1 flex-col items-start gap-2 p-4">
        <p className="text-sm font-semibold text-accent">
          {animal.shelter_status === "foster" ? a.statuses.foster : a.statuses.available}
        </p>
        <h3 className="max-w-full text-2xl font-bold break-words text-foreground">{animal.name}</h3>
        <p className="max-w-full break-words text-muted">{describeAnimal(animal, a, intlLocale)}</p>
        {animal.description && (
          <p className="max-w-full break-words whitespace-pre-line text-foreground">{animal.description}</p>
        )}
        {contact && (
          <div className="mt-auto max-w-full pt-2">
            <a href={contact} target="_blank" rel="noopener noreferrer nofollow" className={`${accentOutlineButtonClass} max-w-full`}>
              <MessageCircle aria-hidden focusable="false" size={18} className="shrink-0" />
              <span className="min-w-0 break-words">{fill(a.ask, { name: animal.name })}</span>
              <span className="sr-only">{t.about.links.newTab}</span>
            </a>
          </div>
        )}
      </div>
    </li>
  );
}
