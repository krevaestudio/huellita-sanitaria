import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { isUuid } from "@/lib/documents/metadata";
import { formatNumber } from "@/lib/studies/format";
import { PANELS } from "@/lib/studies/panels";
import { MAX_RESULT_TEXT } from "@/lib/studies/results-form";
import { getCurrentPet } from "@/lib/pet";
import { ActionForm } from "../../../../medicacion/action-form";
import { PetUnavailable, ReadOnlyNotice } from "../../../../pet-status";
import { backLinkClass, inputClass, labelClass } from "../../../../styles";
import { updateResult } from "../../../actions";
import { RESULT_COLUMNS, type LabResult } from "../../../data";
import { errorSummary } from "@/lib/security/log";

const s = t.studies;
const e = s.entry;
const hintClass = "font-normal text-muted";

export default function EditResultPage({ params }: PageProps<"/estudios/resultados/[id]/editar">) {
  return (
    <section className="space-y-4">
      <Link href="/estudios" className={backLinkClass}>
        ← {s.back}
      </Link>
      <h1 className="text-2xl font-semibold text-foreground">{s.editTitle}</h1>
      <Suspense fallback={<p className="text-muted">{s.loading}</p>}>
        <EditResult params={params} />
      </Suspense>
    </section>
  );
}

async function EditResult({ params }: Pick<PageProps<"/estudios/resultados/[id]/editar">, "params">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const { supabase, pet, error: petError } = await getCurrentPet();
  if (!pet) return <PetUnavailable error={petError} />;
  if (pet.readOnly) return <ReadOnlyNotice />;

  const { data: row, error } = await supabase
    .from("lab_results")
    .select(RESULT_COLUMNS)
    .eq("id", id)
    .eq("pet_id", pet.id)
    .maybeSingle();
  if (error) {
    console.error("Failed to load lab result", id, errorSummary(error));
    return (
      <p role="alert" className="text-danger">
        {s.loadError}
      </p>
    );
  }
  if (!row) notFound();

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <ActionForm action={updateResult.bind(null, row.id)} submitLabel={s.saveResult} pendingLabel={s.saving}>
        <ResultFields row={row} />
      </ActionForm>
    </div>
  );
}

const numberText = (value: number | null) => (value === null ? "" : formatNumber(value));

function ResultFields({ row }: { row: LabResult }) {
  const value = row.value_numeric !== null ? formatNumber(row.value_numeric) : (row.value_text ?? "");
  const panelIsKnown = !row.panel || (PANELS as readonly string[]).includes(row.panel);
  const text = (name: string, label: string, defaultValue: string, extra: Record<string, string> = {}) => (
    <label className={labelClass}>
      {label}
      <input name={name} type="text" autoComplete="off" maxLength={MAX_RESULT_TEXT} defaultValue={defaultValue} className={inputClass} {...extra} />
    </label>
  );

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className={labelClass}>
          {e.sampledOn}
          <input name="sampled_on" type="date" required defaultValue={row.sampled_on} className={inputClass} />
        </label>
        {text("lab", e.lab, row.lab ?? "")}
        <label className={labelClass}>
          {e.panel}
          <select name="panel" defaultValue={row.panel ?? ""} className={inputClass}>
            <option value="">{e.choosePanel}</option>
            {PANELS.map((panel) => (
              <option key={panel} value={panel}>
                {s.panels[panel]}
              </option>
            ))}
            {!panelIsKnown && <option value={row.panel!}>{row.panel}</option>}
          </select>
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {text("analyte", e.analyte, row.analyte, { required: "" })}
        <label className={labelClass}>
          {e.code}
          <input name="analyte_code" type="text" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={100} defaultValue={row.analyte_code ?? ""} className={inputClass} />
          <span className={hintClass}>{e.codeHint}</span>
        </label>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {text("value", e.value, value, { required: "" })}
        {text("unit", e.unit, row.unit ?? "")}
        {text("ref_low", e.refLow, numberText(row.ref_low), { inputMode: "decimal" })}
        {text("ref_high", e.refHigh, numberText(row.ref_high), { inputMode: "decimal" })}
      </div>
      <p className="text-sm text-muted">{e.valueHint}</p>
      <div className="grid gap-4 sm:grid-cols-3">
        {text("ref_text", e.refText, row.ref_text ?? "", { placeholder: e.refTextHint })}
        {text("method", e.method, row.method ?? "")}
        <label className={labelClass}>
          {e.interpretation}
          <select name="manual_flag" defaultValue={row.flag === "abnormal" || row.flag === "normal" ? row.flag : ""} className={inputClass}>
            <option value="">{e.interpretationNone}</option>
            <option value="normal">{s.flags.normal}</option>
            <option value="abnormal">{s.flags.abnormal}</option>
          </select>
        </label>
      </div>
    </>
  );
}
