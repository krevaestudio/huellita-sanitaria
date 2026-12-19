"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { t } from "@/lib/i18n";
import { MAX_BREED_LENGTH, MAX_NAME_LENGTH, MAX_NOTES_LENGTH, SEXES, isSex } from "@/lib/pets/form";
import { SPECIES } from "@/lib/pets/species";
import { MessageText, useTransientMessage } from "../medicacion/use-transient-message";
import { field, fieldRowClass, fieldStackClass, formColumnClass, inputClass, submitButtonClass } from "../styles";
import { FormActions } from "../ui/form-actions";
import { Section } from "../ui/section";
import { resetOnHide } from "../../reset-on-hide";
import type { PetActionResult } from "./actions";
import { AnimalFields, MicrochipField, type AnimalDefaults } from "./animal-fields";
import { errorSummary } from "@/lib/security/log";

const p = t.pets;
const f = p.fields;

export type PetFormDefaults = {
  name: string;
  species: string;
  breed: string | null;
  sex: string | null;
  birth_date: string | null;
  weight_kg: number | null;
  notes: string | null;
  /** Set for an organization's animal, which also has the shelter fields. */
  organization_id: string | null;
} & AnimalDefaults;

type Props = {
  /** A server action (possibly bound to a pet id). */
  action: (formData: FormData) => Promise<PetActionResult>;
  defaults?: PetFormDefaults;
  submitLabel: string;
  pendingLabel: string;
  /** Approved organizations the user belongs to; with any, a "belongs to" choice is offered. */
  organizations?: { id: string; name: string }[];
  /** Organization chosen at first in "belongs to"; otherwise a personal pet. */
  defaultOrganizationId?: string;
  /** Intake date offered for a new animal. */
  today?: string;
};

export function PetForm({
  action,
  defaults,
  submitLabel,
  pendingLabel,
  organizations = [],
  defaultOrganizationId = "me",
  today,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useTransientMessage();
  const [owner, setOwner] = useState(defaultOrganizationId);
  // Follows the form, which is reset when the route is hidden: React fires no `reset` event then.
  useEffect(() => () => setOwner(defaultOrganizationId), [defaultOrganizationId]);
  // A free-text value stored before this form existed is offered as-is so saving keeps it.
  const legacySex = defaults?.sex && !isSex(defaults.sex) ? defaults.sex : null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await action(data);
        if (!result.ok) {
          setMessage({ tone: "error", text: result.error });
          return;
        }
        // The route stays mounted after navigating away, so reset explicitly.
        form.reset();
        router.push(result.redirectTo);
      } catch (unexpected) {
        console.error("Unexpected pet form error", errorSummary(unexpected));
        setMessage({ tone: "error", text: p.errors.saveFailed });
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      // Hidden routes keep their DOM: discard unsaved edits when the user navigates away.
      ref={resetOnHide}
      className={formColumnClass}
    >
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-6">
        <Section>
          <div className={fieldStackClass}>
            {organizations.length > 0 && (
              <label className={field("medium")}>
                {f.owner}
                <select
                  name="owner"
                  defaultValue={defaultOrganizationId}
                  onChange={(event) => setOwner(event.currentTarget.value)}
                  className={inputClass}
                >
                  <option value="me">{f.ownerMe}</option>
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className={field("full")}>
              {f.name}
              <input name="name" required maxLength={MAX_NAME_LENGTH} defaultValue={defaults?.name ?? ""} className={inputClass} />
            </label>
            <div className={fieldRowClass}>
              <label className={field("select")}>
                {f.species}
                <select name="species" required defaultValue={defaults?.species ?? ""} className={inputClass}>
                  <option value="" disabled>
                    {f.choose}
                  </option>
                  {SPECIES.map((species) => (
                    <option key={species} value={species}>
                      {p.species[species]}
                    </option>
                  ))}
                </select>
              </label>
              <label className={field("medium")}>
                {f.breed}
                <input name="breed" maxLength={MAX_BREED_LENGTH} defaultValue={defaults?.breed ?? ""} className={inputClass} />
              </label>
            </div>
            <div className={fieldRowClass}>
              <label className={field("select")}>
                {f.sex}
                <select name="sex" defaultValue={defaults?.sex ?? ""} className={inputClass}>
                  <option value="">{f.sexUnknown}</option>
                  {SEXES.map((sex) => (
                    <option key={sex} value={sex}>
                      {p.sexes[sex]}
                    </option>
                  ))}
                  {legacySex && <option value={legacySex}>{legacySex}</option>}
                </select>
              </label>
              <label className={field("select")}>
                {f.birthDate}
                <input name="birth_date" type="date" defaultValue={defaults?.birth_date ?? ""} className={inputClass} />
              </label>
              <label className={field("short")}>
                {f.weight}
                <input
                  name="weight_kg"
                  inputMode="decimal"
                  defaultValue={defaults?.weight_kg != null ? String(defaults.weight_kg) : ""}
                  className={inputClass}
                />
              </label>
            </div>
            <label className={field("full")}>
              {f.notes}
              <textarea name="notes" rows={3} maxLength={MAX_NOTES_LENGTH} defaultValue={defaults?.notes ?? ""} className={inputClass} />
            </label>
          </div>
        </Section>
        {defaults?.organization_id ? <AnimalFields defaults={defaults} /> : owner !== "me" && <AnimalFields today={today} />}
        {defaults && !defaults.organization_id && defaults.microchip && (
          <Section>
            <MicrochipField defaultValue={defaults.microchip} />
          </Section>
        )}
      </fieldset>
      <MessageText message={message} />
      <FormActions>
        <button type="submit" disabled={pending} aria-busy={pending} className={submitButtonClass}>
          {pending ? pendingLabel : submitLabel}
        </button>
      </FormActions>
    </form>
  );
}
