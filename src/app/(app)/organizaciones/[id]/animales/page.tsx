import Form from "next/form";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { isUuid } from "@/lib/documents/metadata";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/medications/dates";
import { fill } from "@/lib/medications/text";
import { adoptedAnimals } from "@/lib/organizations/adoptions";
import {
  MAX_QUERY_LENGTH,
  SHELTER_STATUSES,
  animalListPath,
  isShelterStatus,
  listAnimals,
  parseAnimalFilter,
  statusSlug,
  type AnimalFilter,
  type ShelterStatus,
} from "@/lib/organizations/animals";
import { speciesLabel } from "@/lib/pets/species";
import { errorSummary } from "@/lib/security/log";
import { fetchAllRows } from "@/lib/supabase/all-rows";
import { createClient } from "@/lib/supabase/server";
import { selectPet } from "../../../mascotas/actions";
import { PetAvatar } from "../../../pet-avatar";
import { backLinkClass, field, inputClass, pageClass, primaryButtonClass, secondaryButtonClass } from "../../../styles";
import { PageHeader } from "../../../ui/page-header";

const a = t.organizations.animals;

type Props = PageProps<"/organizaciones/[id]/animales">;

export default function AnimalsPage({ params, searchParams }: Props) {
  return (
    <section className={pageClass}>
      <Suspense fallback={<p className="text-muted">{t.dashboard.loading}</p>}>
        <Animals params={params} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function Animals({ params, searchParams }: Props) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const filter = parseAnimalFilter(await searchParams);

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/iniciar-sesion");
  await requireMfaSatisfied(supabase, animalListPath(id, filter));

  // Platform admins can read any organization, so membership is checked on its own.
  const [
    { data: org, error: orgError },
    { data: member, error: memberError },
    { data: current, error: animalsError },
    { data: adoptions, error: adoptionsError },
  ] = await Promise.all([
    supabase.from("organizations").select("name, status").eq("id", id).maybeSingle(),
    supabase
      .from("organization_members")
      .select("role")
      .eq("organization_id", id)
      .eq("user_id", claims.claims.sub)
      .maybeSingle(),
    fetchAllRows((from, to) =>
      supabase
        .from("pets")
        .select("id, name, species, breed, shelter_status, intake_date, microchip, pet_listings(published_at)", { count: "exact" })
        .eq("organization_id", id)
        .order("intake_date", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    ),
    // Adopted by link: they left the organization, whose team reads them until the owner ends it.
    fetchAllRows((from, to) =>
      supabase
        .from("adoptions")
        .select("adopted_at, intake_date, pets(id, name, species, breed, microchip)", { count: "exact" })
        .eq("organization_id", id)
        .order("adopted_at", { ascending: false })
        .order("pet_id")
        .range(from, to),
    ),
  ]);
  const error = orgError ?? memberError ?? animalsError ?? adoptionsError;
  if (error || !current || !adoptions) {
    console.error("Failed to load organization animals", id, errorSummary(error));
    return (
      <p role="alert" className="text-danger">
        {a.loadError}
      </p>
    );
  }
  if (!org || !member) {
    return (
      <p role="alert" className="text-danger">
        {t.organizations.notFound}
      </p>
    );
  }

  const animals: Animal[] = [...current.map(({ pet_listings, ...animal }) => ({
      ...animal,
      adopted_on: null,
      // An adopted animal never appears, even if the team had chosen it.
      on_page: pet_listings?.published_at != null && animal.shelter_status !== "adopted",
    })), ...adoptedAnimals(adoptions).map((animal) => ({ ...animal, on_page: false }))];
  const { rows, page, pages, counts } = listAnimals(animals, filter);

  return (
    <>
      <PageHeader
        title={a.title}
        back={{ href: `/organizaciones/${id}`, label: org.name }}
        action={
          org.status === "approved" ? (
            <Link href={`/mascotas/nueva?organizacion=${id}`} className={`${primaryButtonClass} min-h-11`}>
              {a.add}
            </Link>
          ) : undefined
        }
      />

      {animals.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-4 text-muted">
          {org.status === "approved" ? a.empty : t.organizations.errors.notApproved}
        </p>
      ) : (
        <>
          <Search id={id} filter={filter} />
          <StatusFilter id={id} filter={filter} counts={counts} />
          {rows.length === 0 ? (
            <p className="rounded-xl border border-border bg-surface p-4 text-muted">{a.noMatches}</p>
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border bg-surface px-4 py-2">
              {rows.map((animal) => (
                <AnimalRow key={animal.id} animal={animal} />
              ))}
            </ul>
          )}
          {pages > 1 && <Pages id={id} filter={filter} page={page} pages={pages} />}
        </>
      )}
    </>
  );
}

function Search({ id, filter }: { id: string; filter: AnimalFilter }) {
  return (
    <Form action={animalListPath(id)} className="flex max-w-md flex-wrap items-end">
      <label className={`${field("full")} min-w-0 flex-1`}>
        {a.search}
        {/* Keyed: clearing the search navigates without remounting the field. */}
        <input
          key={filter.query}
          name="buscar"
          type="search"
          maxLength={MAX_QUERY_LENGTH}
          defaultValue={filter.query}
          className={`${inputClass} min-h-11 rounded-r-none`}
        />
      </label>
      {filter.status && <input type="hidden" name="estado" value={statusSlug(filter.status)} />}
      <button type="submit" className={`${secondaryButtonClass} min-h-11 -ml-px rounded-l-none`}>
        {a.searchSubmit}
      </button>
      {filter.query && (
        <Link href={animalListPath(id, { status: filter.status })} className={`${backLinkClass} basis-full`}>
          {a.clearSearch}
        </Link>
      )}
    </Form>
  );
}

function StatusFilter({
  id,
  filter,
  counts,
}: {
  id: string;
  filter: AnimalFilter;
  counts: Record<ShelterStatus | "all", number>;
}) {
  const options = [
    { status: null, label: a.all, count: counts.all },
    ...SHELTER_STATUSES.map((status) => ({ status, label: a.filters[status], count: counts[status] })),
  ];
  return (
    <nav aria-label={a.filterLabel} className="flex flex-wrap gap-2 text-sm">
      {options.map(({ status, label, count }) => {
        const selected = filter.status === status;
        return (
          <Link
            key={status ?? "all"}
            href={animalListPath(id, { query: filter.query, status })}
            scroll={false}
            aria-current={selected ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 py-2.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-ring ${
              selected
                ? "border-accent bg-accent text-on-accent"
                : "border-border bg-surface text-muted hover:bg-surface-muted hover:text-foreground"
            }`}
          >
            {label} ({count})
          </Link>
        );
      })}
    </nav>
  );
}

type Animal = {
  id: string;
  name: string;
  species: string;
  breed: string | null;
  shelter_status: string | null;
  intake_date: string | null;
  microchip: string | null;
  /** Day it moved to the adopter's account; null while it belongs to the organization. */
  adopted_on: string | null;
  /** The team chose to show it on the organization's public page. */
  on_page: boolean;
};

/**
 * The row opens the animal as the current one (its dashboard); editing is a separate link, and
 * only while the animal belongs to the organization.
 */
function AnimalRow({ animal }: { animal: Animal }) {
  const details = [
    [speciesLabel(animal.species, t.pets.species), animal.breed].filter(Boolean).join(" · "),
    [
      animal.intake_date && fill(a.intake, { date: formatDate(animal.intake_date) }),
      animal.adopted_on && fill(a.adoptedOn, { date: formatDate(animal.adopted_on) }),
      animal.microchip && fill(a.microchip, { code: animal.microchip }),
    ]
      .filter(Boolean)
      .join(" · "),
  ].filter(Boolean);
  return (
    <li className="flex items-center gap-2 py-1">
      <form action={selectPet} className="min-w-0 flex-1">
        <input type="hidden" name="pet_id" value={animal.id} />
        <button
          type="submit"
          className="-mx-2 flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          <PetAvatar species={animal.species} />
          <span className="grid min-w-0 flex-1 gap-x-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.5fr)] md:items-center">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-medium break-words text-foreground">{animal.name}</span>
              {isShelterStatus(animal.shelter_status) && <AnimalStatusBadge status={animal.shelter_status} />}
              {animal.on_page && <span className="text-xs font-medium text-accent">{a.onPage}</span>}
            </span>
            {details.map((line) => (
              <span key={line} className="block text-sm break-words text-muted">
                {line}
              </span>
            ))}
          </span>
        </button>
      </form>
      {!animal.adopted_on && (
        <Link
          href={`/mascotas/${animal.id}/editar`}
          aria-label={fill(a.editNamed, { name: animal.name })}
          className="inline-flex min-h-11 shrink-0 items-center px-2 text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          {t.pets.edit}
        </Link>
      )}
    </li>
  );
}

function AnimalStatusBadge({ status }: { status: ShelterStatus }) {
  const tone = { available: "border-accent text-accent", foster: "border-foreground text-foreground", adopted: "border-border text-muted" };
  return (
    <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${tone[status]}`}>{a.statuses[status]}</span>
  );
}

function Pages({ id, filter, page, pages }: { id: string; filter: AnimalFilter; page: number; pages: number }) {
  const link = (target: number, label: string) => (
    <Link href={animalListPath(id, { ...filter, page: target })} className={`${secondaryButtonClass} min-h-11`}>
      {label}
    </Link>
  );
  return (
    <nav aria-label={a.pagesLabel} className="flex flex-wrap items-center justify-center gap-3 text-sm text-muted">
      {page > 1 && link(page - 1, a.previous)}
      <span>{fill(a.pageOf, { page: String(page), pages: String(pages) })}</span>
      {page < pages && link(page + 1, a.next)}
    </nav>
  );
}
