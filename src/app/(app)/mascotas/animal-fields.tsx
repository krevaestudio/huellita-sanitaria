import { t } from "@/lib/i18n";
import { SHELTER_STATUSES } from "@/lib/organizations/animals";
import { inputClass, labelClass } from "../styles";

const f = t.pets.fields;

export type AnimalDefaults = {
  shelter_status: string | null;
  intake_date: string | null;
  microchip: string | null;
};

/** Shelter fields of the pet form, only for an organization's animal. */
export function AnimalFields({ defaults, today }: { defaults?: AnimalDefaults; today?: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className={labelClass}>
        {f.shelterStatus}
        <select name="shelter_status" required defaultValue={defaults?.shelter_status ?? "available"} className={inputClass}>
          {SHELTER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {t.organizations.animals.statuses[status]}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        {f.intakeDate}
        <input name="intake_date" type="date" defaultValue={(defaults ? defaults.intake_date : today) ?? ""} className={inputClass} />
      </label>
      <MicrochipField defaultValue={defaults?.microchip} />
    </div>
  );
}

/** On its own for an adopted pet, which keeps its microchip but not the shelter fields. */
export function MicrochipField({ defaultValue }: { defaultValue?: string | null }) {
  return (
    <label className={labelClass}>
      {f.microchip}
      <input
        name="microchip"
        maxLength={30}
        autoComplete="off"
        defaultValue={defaultValue ?? ""}
        className={inputClass}
        aria-describedby="microchip-hint"
      />
      <span id="microchip-hint" className="text-xs font-normal text-muted">
        {f.microchipHint}
      </span>
    </label>
  );
}
