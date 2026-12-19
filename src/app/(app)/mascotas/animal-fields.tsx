import { t } from "@/lib/i18n";
import { SHELTER_STATUSES } from "@/lib/organizations/animals";
import { field, fieldRowClass, hintClass, inputClass } from "../styles";
import { Section } from "../ui/section";

const f = t.pets.fields;

export type AnimalDefaults = {
  shelter_status: string | null;
  intake_date: string | null;
  microchip: string | null;
};

/** Shelter fields of the pet form, only for an organization's animal. */
export function AnimalFields({ defaults, today }: { defaults?: AnimalDefaults; today?: string }) {
  return (
    <Section title={f.shelterSection}>
      <div className={fieldRowClass}>
        <label className={field("select")}>
          {f.shelterStatus}
          <select name="shelter_status" required defaultValue={defaults?.shelter_status ?? "available"} className={inputClass}>
            {SHELTER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {t.organizations.animals.statuses[status]}
              </option>
            ))}
          </select>
        </label>
        <label className={field("select")}>
          {f.intakeDate}
          <input name="intake_date" type="date" defaultValue={(defaults ? defaults.intake_date : today) ?? ""} className={inputClass} />
        </label>
      </div>
      <MicrochipField defaultValue={defaults?.microchip} />
    </Section>
  );
}

/** On its own for an adopted pet, which keeps its microchip but not the shelter fields. */
export function MicrochipField({ defaultValue }: { defaultValue?: string | null }) {
  return (
    <label className={field("medium")}>
      {f.microchip}
      <input
        name="microchip"
        maxLength={30}
        autoComplete="off"
        defaultValue={defaultValue ?? ""}
        className={inputClass}
        aria-describedby="microchip-hint"
      />
      <span id="microchip-hint" className={hintClass}>
        {f.microchipHint}
      </span>
    </label>
  );
}
