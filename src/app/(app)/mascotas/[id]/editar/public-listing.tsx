import Link from "next/link";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { profileAddress } from "@/lib/organizations/public-address";
import { MAX_LISTING_LENGTH } from "@/lib/organizations/public-animals";
import { errorSummary } from "@/lib/security/log";
import type { createClient } from "@/lib/supabase/server";
import { AnimalPhoto } from "../../../../refugios/animal-photo";
import { ActionForm } from "../../../medicacion/action-form";
import { inputClass, labelClass } from "../../../styles";
import { removeAnimalPhoto, saveListing } from "../../public-page-actions";
import { ConfirmAction } from "./confirm-action";
import { PhotoForm } from "./photo-form";

const p = t.pets.publicPage;

type Props = {
  pet: { id: string; name: string; species: string; shelter_status: string | null };
  organizationId: string;
  supabase: Awaited<ReturnType<typeof createClient>>;
};

/** How an organization's animal appears on its public page. Any member of the team decides it. */
export async function PublicListing({ pet, organizationId, supabase }: Props) {
  const [organization, page, listing] = await Promise.all([
    supabase.from("organizations").select("name, status").eq("id", organizationId).maybeSingle(),
    supabase.from("organization_profiles").select("slug, published").eq("organization_id", organizationId).maybeSingle(),
    supabase.from("pet_listings").select("description, photo_path, published_at").eq("pet_id", pet.id).maybeSingle(),
  ]);
  const error = organization.error ?? page.error ?? listing.error;
  if (error) console.error("Failed to load the public listing of an animal", pet.id, errorSummary(error));
  const org = organization.data;
  const approved = org?.status === "approved";
  const photo = listing.data?.photo_path ?? null;

  return (
    <section aria-labelledby="pet-public-title" className="space-y-4 rounded-xl border border-border bg-surface p-4">
      <h2 id="pet-public-title" className="text-lg font-semibold text-foreground">
        {p.title}
      </h2>
      {error || !org ? (
        <p role="alert" className="text-sm text-danger">
          {p.loadError}
        </p>
      ) : (
        <>
          <p className="text-sm text-muted">{p.help}</p>
          {!approved ? (
            <p className="text-sm text-foreground">{p.notApproved}</p>
          ) : pet.shelter_status === "adopted" ? (
            <p className="text-sm text-foreground">{p.adopted}</p>
          ) : page.data?.slug && page.data.published ? (
            <Link href={profileAddress(page.data.slug)} className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
              {p.open}
            </Link>
          ) : (
            <p className="text-sm break-words text-foreground">{fill(p.pageUnpublished, { name: org.name })}</p>
          )}
          {photo && (
            <div className="space-y-2">
              <AnimalPhoto animal={pet} path={photo} className="max-w-xs rounded-lg" />
              <ConfirmAction
                label={p.photo.remove}
                question={p.photo.removeConfirm}
                pendingLabel={p.photo.removing}
                action={removeAnimalPhoto.bind(null, pet.id)}
              />
            </div>
          )}
          {approved && <PhotoForm petId={pet.id} />}
          <ActionForm action={saveListing.bind(null, pet.id)} submitLabel={p.save} pendingLabel={p.saving}>
            <label className={labelClass}>
              {p.description}
              <textarea
                name="description"
                rows={3}
                maxLength={MAX_LISTING_LENGTH}
                defaultValue={listing.data?.description ?? ""}
                aria-describedby="listing-hint"
                className={inputClass}
              />
              <span id="listing-hint" className="text-xs font-normal text-muted">
                {p.descriptionHint}
              </span>
            </label>
            <label className="flex min-h-11 items-center gap-3 font-medium text-foreground">
              <input name="published" type="checkbox" defaultChecked={listing.data?.published_at != null} className="size-5 accent-accent" />
              {p.show}
            </label>
          </ActionForm>
        </>
      )}
    </section>
  );
}
