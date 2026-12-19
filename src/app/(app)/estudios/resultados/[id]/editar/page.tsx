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
import { field, hintClass as hintTextClass, inputClass, pageClass, type FieldWidth } from "../../../../styles";
import { FieldGrid } from "../../../../ui/field-grid";
import { PageHeader } from "../../../../ui/page-header";
import { Section } from "../../../../ui/section";
import { updateResult } from "../../../actions";
import { RESULT_COLUMNS, type LabResult } from "../../../data";
import { errorSummary } from "@/lib/security/log";

const s = t.studies;
const e = s.entry;
const hintClass = hintTextClass;

export default function EditResultPage({ params }: PageProps<"/estudios/resultados/[id]/editar">) {
  return (
    <section className={pageClass}>
      <PageHeader title={s.editTitle} back={{ href: "/estudios", label: s.back }} />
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
    <ActionForm action={updateResult.bind(null, row.id)} submitLabel={s.saveResult} pendingLabel={s.saving} layout="sections">
      <ResultFields row={row} />
    </ActionForm>
  );
}

const numberText = (value: number | null) => (value === null ? "" : formatNumber(value));

function ResultFields({ row }: { row: LabResult }) {
  const value = row.value_numeric !== null ? formatNumber(row.value_numeric) : (row.value_text ?? "");
  const panelIsKnown = !row.panel || (PANELS as readonly string[]).includes(row.panel);
  const text = (name: string, label: string, defaultValue: string, width: FieldWidth, extra: Record<string, string> = {}) => (
    <label className={field(width)}>
      {label}
      <input name={name} type="text" autoComplete="off" maxLength={MAX_RESULT_TEXT} defaultValue={defaultValue} className={inputClass} {...extra} />
    </label>
  );

  return (
    <>
      <Section>
        <FieldGrid>
          <label className={field("full")}>
            {e.sampledOn}
            <input name="sampled_on" type="date" required defaultValue={row.sampled_on} className={inputClass} />
          </label>
          {text("lab", e.lab, row.lab ?? "", "full")}
          <label className={field("full")}>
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
        </FieldGrid>
      </Section>
      <Section description={e.valueHint}>
        <FieldGrid>
          {text("analyte", e.analyte, row.analyte, "full", { required: "" })}
          {text("value", e.value, value, "full", { required: "" })}
          {text("unit", e.unit, row.unit ?? "", "full")}
          {text("ref_low", e.refLow, numberText(row.ref_low), "full", { inputMode: "decimal" })}
          {text("ref_high", e.refHigh, numberText(row.ref_high), "full", { inputMode: "decimal" })}
          <label className={field("full")}>
            {e.interpretation}
            <select name="manual_flag" defaultValue={row.flag === "abnormal" || row.flag === "normal" ? row.flag : ""} className={inputClass}>
              <option value="">{e.interpretationNone}</option>
              <option value="normal">{s.flags.normal}</option>
              <option value="abnormal">{s.flags.abnormal}</option>
            </select>
          </label>
        </FieldGrid>
      </Section>
      <Section title={e.moreFields}>
        <FieldGrid>
          <label className={field("full")}>
            {e.code}
            <input name="analyte_code" type="text" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={100} defaultValue={row.analyte_code ?? ""} className={inputClass} />
            <span className={hintClass}>{e.codeHint}</span>
          </label>
          {text("ref_text", e.refText, row.ref_text ?? "", "full", { placeholder: e.refTextHint })}
          {text("method", e.method, row.method ?? "", "full")}
        </FieldGrid>
      </Section>
    </>
  );
}
