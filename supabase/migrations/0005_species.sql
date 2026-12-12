-- Any species: drop the 'dog' default and limit `pets.species` to the supported list
-- (keep in sync with src/lib/pets/species.ts). Idempotent: safe to run more than once.

alter table public.pets alter column species drop default;

alter table public.pets drop constraint if exists pets_species_check;
alter table public.pets
  add constraint pets_species_check
  check (species in ('dog', 'cat', 'bird', 'rabbit', 'rodent', 'ferret', 'reptile', 'other'));
