import Link from "next/link";
import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { getPetChoices } from "@/lib/pet";
import { selectPet } from "./pets/actions";

const s = t.pets.switcher;

const addLinkClass =
  "inline-flex min-h-11 items-center rounded-md px-2 text-sm text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";

/**
 * Current pet in the header. With two or more pets, a native select switches between them
 * (a plain form post: works without JavaScript). Reads cookies, so it streams behind Suspense.
 */
export function PetSwitcher() {
  return (
    <Suspense fallback={null}>
      <PetSwitcherContent />
    </Suspense>
  );
}

async function PetSwitcherContent() {
  const { pets, current, error } = await getPetChoices();
  // Nothing to show while onboarding (no pets yet) or when the lookup failed (the page reports it).
  if (error || !current) return null;

  return (
    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
      {pets.length > 1 ? (
        <form action={selectPet} className="flex items-center gap-2">
          <label htmlFor="pet-switcher" className="sr-only">
            {s.label}
          </label>
          <select
            id="pet-switcher"
            name="pet_id"
            defaultValue={current.id}
            className="min-h-11 max-w-48 rounded-lg border border-input-border bg-surface px-3 py-2 text-base text-foreground outline-none focus:border-ring focus:ring-1 focus:ring-ring sm:text-sm"
          >
            {pets.map((pet) => (
              <option key={pet.id} value={pet.id}>
                {pet.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="min-h-11 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {s.switch}
          </button>
        </form>
      ) : (
        <p className="text-sm font-medium text-foreground">
          <span className="sr-only">{s.label}: </span>
          {current.name}
        </p>
      )}
      <Link href="/pets/new" className={addLinkClass}>
        + {s.add}
      </Link>
    </div>
  );
}
