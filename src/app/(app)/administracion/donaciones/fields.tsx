import { t } from "@/lib/i18n";
import { MAX_DONOR_NAME_LENGTH } from "@/lib/donations/donation";
import type { DonationRow } from "@/lib/donations/data";
import { inputClass, labelClass } from "../../styles";

const a = t.adminDonations;

/** Inputs of the add and edit forms; `donation` fills them when editing. */
export function DonationFields({ donation, today }: { donation?: DonationRow; today: string }) {
  return (
    <>
      <label className={labelClass}>
        {a.donorName}
        <input name="donor_name" maxLength={MAX_DONOR_NAME_LENGTH} defaultValue={donation?.donor_name ?? ""} className={inputClass} aria-describedby="donor-name-hint" />
        <span id="donor-name-hint" className="text-xs font-normal text-muted">{a.donorNameHint}</span>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          {a.amount}
          <input name="amount" required inputMode="decimal" defaultValue={donation ? String(donation.amount) : ""} className={inputClass} aria-describedby="amount-hint" />
          <span id="amount-hint" className="text-xs font-normal text-muted">{a.amountHint}</span>
        </label>
        <label className={labelClass}>
          {a.currency}
          <input name="currency" required maxLength={3} autoCapitalize="characters" defaultValue={donation?.currency ?? "ARS"} className={inputClass} aria-describedby="currency-hint" />
          <span id="currency-hint" className="text-xs font-normal text-muted">{a.currencyHint}</span>
        </label>
      </div>
      <label className={labelClass}>
        {a.donatedOn}
        <input name="donated_on" type="date" required defaultValue={donation?.donated_on ?? today} className={inputClass} />
      </label>
    </>
  );
}
