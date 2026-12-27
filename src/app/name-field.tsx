import type { ComponentProps } from "react";
import { MAX_NAME_LENGTH } from "@/lib/account/name";
import { t } from "@/lib/i18n";
import { inputClass, labelClass } from "./(app)/styles";

/** "Your name" input, shared by the account page and the forms that share a pet. */
export function NameField({ label = t.account.nameLabel, hint, ...input }: { label?: string; hint?: string } & Pick<ComponentProps<"input">, "defaultValue" | "value" | "onChange">) {
  return (
    <label className={labelClass}>
      {label}
      <input {...input} name="name" autoComplete="name" required maxLength={MAX_NAME_LENGTH} className={`${inputClass} min-h-11`} />
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}
