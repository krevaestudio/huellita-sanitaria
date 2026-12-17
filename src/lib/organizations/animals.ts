import { isValidIsoDate } from "@/lib/medications/dates";

/** Values of `pets.shelter_status` (0021_organization_animals.sql). */
export const SHELTER_STATUSES = ["available", "foster", "adopted"] as const;
export type ShelterStatus = (typeof SHELTER_STATUSES)[number];

export function isShelterStatus(value: unknown): value is ShelterStatus {
  return typeof value === "string" && (SHELTER_STATUSES as readonly string[]).includes(value);
}

export type AnimalFields = {
  shelter_status: ShelterStatus;
  intake_date: string | null;
  microchip: string | null;
};

export type AnimalFieldsError = "invalidShelterStatus" | "invalidIntakeDate" | "invalidMicrochip";

/** Mirrors the `pets.microchip` check constraint. */
const MICROCHIP_RE = /^[0-9A-Z]{9,15}$/;

/** Microchips are often written in groups: spaces, hyphens and dots do not count. */
function normalizeMicrochip(value: string): string {
  return value.replace(/[\s.-]/g, "").toUpperCase();
}

function text(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/** The microchip of the pet form. A personal pet keeps the one it had when it was adopted. */
export function parseMicrochip(
  data: FormData,
): { ok: true; value: Pick<AnimalFields, "microchip"> } | { ok: false; error: "invalidMicrochip" } {
  const microchip = normalizeMicrochip(text(data, "microchip"));
  if (microchip && !MICROCHIP_RE.test(microchip)) return { ok: false, error: "invalidMicrochip" };
  return { ok: true, value: { microchip: microchip || null } };
}

/** The shelter fields of the pet form, only for an organization's animal. */
export function parseAnimalFields(
  data: FormData,
): { ok: true; value: AnimalFields } | { ok: false; error: AnimalFieldsError } {
  const status = text(data, "shelter_status");
  if (!isShelterStatus(status)) return { ok: false, error: "invalidShelterStatus" };

  const intakeDate = text(data, "intake_date");
  if (intakeDate && !isValidIsoDate(intakeDate)) return { ok: false, error: "invalidIntakeDate" };

  const microchip = parseMicrochip(data);
  if (!microchip.ok) return microchip;

  return { ok: true, value: { shelter_status: status, intake_date: intakeDate || null, ...microchip.value } };
}

/** What the list shows: `page` starts at 1 and a null `status` means all of them. */
export type AnimalFilter = { query: string; status: ShelterStatus | null; page: number };

/** Statuses as written in the list's address, in Spanish like every route. */
const STATUS_SLUGS: Record<ShelterStatus, string> = {
  available: "disponible",
  foster: "en-transito",
  adopted: "adoptado",
};

export const MAX_QUERY_LENGTH = 100;

export function parseAnimalFilter(params: Record<string, string | string[] | undefined>): AnimalFilter {
  const { buscar, estado, pagina } = params;
  return {
    query: typeof buscar === "string" ? buscar.trim().slice(0, MAX_QUERY_LENGTH) : "",
    status: SHELTER_STATUSES.find((status) => STATUS_SLUGS[status] === estado) ?? null,
    page: typeof pagina === "string" && /^[1-9]\d{0,5}$/.test(pagina) ? Number(pagina) : 1,
  };
}

export function animalListPath(organizationId: string, filter: Partial<AnimalFilter> = {}): string {
  const params = new URLSearchParams();
  if (filter.query) params.set("buscar", filter.query);
  if (filter.status) params.set("estado", STATUS_SLUGS[filter.status]);
  if (filter.page && filter.page > 1) params.set("pagina", String(filter.page));
  const search = params.toString();
  return `/organizaciones/${organizationId}/animales${search ? `?${search}` : ""}`;
}

/** The status' value for a hidden `estado` field, so a search keeps the chosen status. */
export function statusSlug(status: ShelterStatus): string {
  return STATUS_SLUGS[status];
}

export type ListedAnimal = { name: string; shelter_status: string | null; microchip: string | null };

const ANIMALS_PER_PAGE = 50;

/** Lowercase and without accents, so "lucia" finds "Lucía". */
function searchable(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/**
 * The page of animals that match a filter, in the order given, and how many match the search in
 * each status. It works on the whole list: a shelter's fits in one response or a few.
 */
export function listAnimals<T extends ListedAnimal>(
  animals: readonly T[],
  { query, status, page }: AnimalFilter,
): { rows: T[]; page: number; pages: number; counts: Record<ShelterStatus | "all", number> } {
  const name = searchable(query);
  const microchip = normalizeMicrochip(query);
  const found = animals.filter(
    (animal) =>
      !query ||
      searchable(animal.name).includes(name) ||
      (microchip !== "" && animal.microchip !== null && animal.microchip.includes(microchip)),
  );

  const counts = { all: found.length, available: 0, foster: 0, adopted: 0 };
  for (const animal of found) if (isShelterStatus(animal.shelter_status)) counts[animal.shelter_status] += 1;

  const matches = status ? found.filter((animal) => animal.shelter_status === status) : found;
  const pages = Math.max(1, Math.ceil(matches.length / ANIMALS_PER_PAGE));
  const shown = Math.min(page, pages);
  return { rows: matches.slice((shown - 1) * ANIMALS_PER_PAGE, shown * ANIMALS_PER_PAGE), page: shown, pages, counts };
}
