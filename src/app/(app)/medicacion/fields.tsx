import { t } from "@/lib/i18n";
import { MAX_NAME_LENGTH, type MedicationInfo } from "@/lib/medications/form";
import {
  AS_NEEDED,
  FREQUENCY_PRESETS,
  frequencyChoice,
  MAX_QUANTITY_LENGTH,
  OTHER,
  QUANTITY_PRESETS,
  quantityChoice,
  WEEKLY_HOURS,
} from "@/lib/medications/presets";
import { fill } from "@/lib/medications/text";
import { field, fieldRowClass, hintClass as hintTextClass, inputClass } from "../styles";
import type { Regimen } from "./data";

const f = t.medications.fields;
const hintClass = hintTextClass;

// The "Other" input is revealed with CSS (`:has(option:checked)`), so it follows the select
// after a native form.reset() without any client state.
const otherQuantityClass = "hidden flex-col gap-1.5 text-sm font-medium text-foreground group-has-[.other-option:checked]/quantity:flex";
const otherFrequencyClass = "hidden flex-col gap-1.5 text-sm font-medium text-foreground group-has-[.other-option:checked]/frequency:flex";

export function InfoFields({ defaults }: { defaults?: Partial<MedicationInfo> }) {
  return (
    <>
      <label className={field("full")}>
        {f.name}
        <input name="name" type="text" required maxLength={MAX_NAME_LENGTH} defaultValue={defaults?.name ?? ""} className={inputClass} />
      </label>
      <label className={field("full")}>
        {f.purpose}
        <textarea name="purpose" rows={2} defaultValue={defaults?.purpose ?? ""} placeholder={f.purposeHint} className={inputClass} />
      </label>
      <div className={fieldRowClass}>
        <label className={field("medium")}>
          {f.activeIngredient}
          <input name="active_ingredient" type="text" defaultValue={defaults?.active_ingredient ?? ""} className={inputClass} />
        </label>
        <label className={field("select")}>
          {f.strength}
          <input name="strength" type="text" defaultValue={defaults?.strength ?? ""} placeholder={f.strengthHint} className={inputClass} />
        </label>
      </div>
      <label className={field("medium")}>
        {f.prescriber}
        <input name="prescriber" type="text" defaultValue={defaults?.prescriber ?? ""} className={inputClass} />
      </label>
      <label className={field("full")}>
        {f.notes}
        <textarea name="notes" rows={2} defaultValue={defaults?.notes ?? ""} className={inputClass} />
      </label>
    </>
  );
}

type RegimenDefaults = Partial<Omit<Regimen, "id">>;

function frequencyOptionLabel(hours: number): string {
  return hours === WEEKLY_HOURS ? f.weeklyOption : fill(f.frequencyOption, { hours });
}

export function RegimenFields({ defaults }: { defaults?: RegimenDefaults }) {
  const quantity = quantityChoice(defaults?.dose);
  const frequency = frequencyChoice(defaults?.frequency_hours);
  return (
    <>
      <div className={fieldRowClass}>
        <div className="group/quantity flex w-full flex-col gap-4 sm:w-44">
          <label className={field("full")}>
            {f.quantity}
            <select name="dose_choice" required defaultValue={quantity.choice} className={inputClass}>
              <option value="" disabled>
                {f.choose}
              </option>
              {QUANTITY_PRESETS.map((preset) => (
                <option key={preset} value={preset}>
                  {preset}
                </option>
              ))}
              <option value={OTHER} className="other-option">
                {f.otherOption}
              </option>
            </select>
          </label>
          <label className={otherQuantityClass}>
            {f.quantityOther}
            <input
              name="dose_other"
              type="text"
              maxLength={MAX_QUANTITY_LENGTH}
              autoComplete="off"
              defaultValue={quantity.other}
              placeholder={f.quantityOtherHint}
              className={inputClass}
            />
          </label>
        </div>
        <div className="group/frequency flex w-full flex-col gap-4 sm:w-56">
          <label className={field("full")}>
            {f.frequency}
            <select name="frequency_choice" required defaultValue={frequency.choice} className={inputClass}>
              <option value="" disabled>
                {f.choose}
              </option>
              {FREQUENCY_PRESETS.map((hours) => (
                <option key={hours} value={String(hours)}>
                  {frequencyOptionLabel(hours)}
                </option>
              ))}
              <option value={AS_NEEDED}>{f.asNeededOption}</option>
              <option value={OTHER} className="other-option">
                {f.otherOption}
              </option>
            </select>
          </label>
          <label className={otherFrequencyClass}>
            {f.frequencyOther}
            <input
              name="frequency_other"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              defaultValue={frequency.other}
              placeholder="36"
              className={inputClass}
            />
            <span className={hintClass}>{f.frequencyOtherHint}</span>
          </label>
        </div>
      </div>
      <div className={fieldRowClass}>
        <label className={field("select")}>
          {f.startsOn}
          <input name="starts_on" type="date" required defaultValue={defaults?.starts_on ?? ""} className={inputClass} />
        </label>
        <label className={field("select")}>
          {f.endsOn}
          <input name="ends_on" type="date" defaultValue={defaults?.ends_on ?? ""} className={inputClass} />
        </label>
      </div>
      <label className={field("full")}>
        {f.instructions}
        <textarea name="instructions" rows={2} defaultValue={defaults?.instructions ?? ""} placeholder={f.instructionsHint} className={inputClass} />
      </label>
    </>
  );
}
