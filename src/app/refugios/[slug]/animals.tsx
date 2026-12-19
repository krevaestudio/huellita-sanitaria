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
import { Eyebrow, Heading } from "@/app/ui/section";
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
    <section id="animales" aria-labelledby="animals-title" className="mx-auto w-full max-w-content px-4 py-20 sm:px-6 sm:py-26">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div>
          <Eyebrow>{t.shelterPage.nav.animals}</Eyebrow>
          <h2 id="animals-title" className="mt-3.5 text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-[2.625rem]">
            <Heading start={a.titleStart} accent={a.titleAccent} />
          </h2>
          <p className="mt-3 text-muted">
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
                className={`min-h-11 cursor-pointer rounded-full border px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring ${
                  species === option
                    ? "border-accent bg-accent text-on-accent"
                    : "border-[#334155] bg-transparent text-foreground hover:border-accent"
                }`}
              >
                {option ? a.plurals[option] : a.all}
              </button>
            ))}
          </div>
        )}
      </div>
      <ul className="mt-10 grid grid-cols-[repeat(auto-fill,minmax(min(100%,18.75rem),1fr))] gap-6">
        {shown.map((animal) => (
          // The animals come without an id and the list never changes: its position identifies each one.
          <AnimalCard key={animals.indexOf(animal)} animal={animal} shelter={shelter} />
        ))}
      </ul>
      {shown.length < matches.length && (
        <p className="mt-9 text-center">
          <button type="button" onClick={() => setExpanded(true)} className="btn btn-ghost cursor-pointer">
            {fill(a.more, { count: matches.length })}
          </button>
        </p>
      )}
    </section>
  );
}

function AnimalCard({ animal, shelter }: { animal: PublicAnimal; shelter: Shelter }) {
  const contact = shelter.whatsapp
    ? whatsappUrl(shelter.whatsapp, fill(a.askMessage, { name: animal.name, shelter: shelter.name }))
    : shelter.instagram && instagramUrl(shelter.instagram);
  return (
    <li className="card flex flex-col overflow-hidden rounded-xl border border-border bg-surface/85">
      <div className="relative">
        <AnimalPhoto animal={animal} path={animal.photo_path} />
        <span
          className={`absolute top-3.5 left-3.5 rounded-md border bg-background px-2.5 py-1 text-[13px] font-semibold ${
            animal.shelter_status === "foster" ? "border-amber-800 text-amber-300" : "border-accent/45 text-accent-hover"
          }`}
        >
          {animal.shelter_status === "foster" ? a.statuses.foster : a.statuses.available}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-5">
        <h3 className="max-w-full text-2xl leading-tight font-bold break-words text-foreground">{animal.name}</h3>
        <p className="max-w-full break-words text-muted">{describeAnimal(animal, a, intlLocale)}</p>
        {animal.description && (
          <p className="mt-1 max-w-full leading-relaxed break-words whitespace-pre-line text-slate-300">{animal.description}</p>
        )}
        {contact && (
          <div className="mt-auto max-w-full pt-4">
            <a href={contact} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-ghost w-full max-w-full">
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
