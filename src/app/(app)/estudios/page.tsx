import Link from "next/link";
import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/medications/dates";
import { fill } from "@/lib/medications/text";
import { isOutOfRange } from "@/lib/studies/flags";
import { latestPerPanel } from "@/lib/studies/latest";
import { panelLabel } from "@/lib/studies/panels";
import { getCurrentPet } from "@/lib/pet";
import { ActionForm } from "../medicacion/action-form";
import { EditorsOnly, PetUnavailable } from "../pet-status";
import { detailsBodyClass, detailsClass, pageClass, primaryButtonClass, summaryClass } from "../styles";
import { PageHeader } from "../ui/page-header";
import { createStudyOrder } from "./actions";
import { loadDocumentOptions, loadOrders, loadResults, type DocumentOption, type LabResult, type StudyOrder } from "./data";
import { OrderFields } from "./fields";
import { ClosedOrderList, PendingOrderCard } from "./order-list";
import { previousResults } from "@/lib/studies/compare";
import { ResultsTable } from "./results-table";

const s = t.studies;

export default function StudiesPage({ searchParams }: PageProps<"/estudios">) {
  return (
    <section className={pageClass}>
      <PageHeader
        title={s.title}
        action={
          <EditorsOnly>
            <Link href="/estudios/resultados/nuevo" className={`${primaryButtonClass} min-h-11`}>
              {s.addResults}
            </Link>
          </EditorsOnly>
        }
      />
      <Suspense fallback={<p className="text-muted">{s.loading}</p>}>
        <StudiesContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

function LoadError() {
  return (
    <p role="alert" className="text-danger">
      {s.loadError}
    </p>
  );
}

async function StudiesContent({ searchParams }: Pick<PageProps<"/estudios">, "searchParams">) {
  const { out } = await searchParams;
  const onlyOutOfRange = out === "1";

  const { supabase, pet, error: petError } = await getCurrentPet();
  if (!pet) return <PetUnavailable error={petError} />;

  const [orders, results, documents] = await Promise.all([
    loadOrders(supabase, pet.id),
    loadResults(supabase, pet.id),
    loadDocumentOptions(supabase, pet.id),
  ]);

  return (
    <div className="space-y-6">
      {orders && documents ? <OrdersSection orders={orders} documents={documents} readOnly={pet.readOnly} /> : <LoadError />}
      {results ? <ResultsSection results={results} onlyOutOfRange={onlyOutOfRange} /> : <LoadError />}
    </div>
  );
}

function OrdersSection({
  orders,
  documents,
  readOnly,
}: {
  orders: StudyOrder[];
  documents: DocumentOption[];
  readOnly: boolean;
}) {
  const pending = orders.filter((order) => order.status === "pending");
  const closed = orders.filter((order) => order.status !== "pending");
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold text-foreground">{s.pendingTitle}</h2>
      {pending.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-4 text-muted">{s.pendingEmpty}</p>
      ) : (
        <ul className="space-y-3">
          {pending.map((order) => (
            <PendingOrderCard key={order.id} order={order} documents={documents} readOnly={readOnly} />
          ))}
        </ul>
      )}

      {!readOnly && (
        <details className={detailsClass}>
          <summary className={summaryClass}>{s.newOrder}</summary>
          <div className={detailsBodyClass}>
            <ActionForm action={createStudyOrder} submitLabel={s.createOrder} pendingLabel={s.saving} resetOnSuccess layout="fields">
              <OrderFields documents={documents} />
            </ActionForm>
          </div>
        </details>
      )}

      <details className={detailsClass}>
        <summary className={summaryClass}>
          {s.closedOrders} ({closed.length})
        </summary>
        <div className={detailsBodyClass}>
          {closed.length === 0 ? <p className="text-sm text-muted">{s.closedEmpty}</p> : <ClosedOrderList orders={closed} />}
        </div>
      </details>
    </section>
  );
}

function ResultsSection({ results, onlyOutOfRange }: { results: LabResult[]; onlyOutOfRange: boolean }) {
  const previous = previousResults(results, results);
  const groups = latestPerPanel(results)
    .map((group) => ({ ...group, rows: onlyOutOfRange ? group.rows.filter((row) => isOutOfRange(row.flag)) : group.rows }))
    .filter((group) => group.rows.length > 0);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-foreground">{s.resultsTitle}</h2>
        {results.length > 0 && <OutOfRangeToggle active={onlyOutOfRange} />}
      </div>
      {results.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-4 text-muted">{s.resultsEmpty}</p>
      ) : groups.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-4 text-muted">{s.noOutOfRange}</p>
      ) : (
        groups.map((group) => (
          <section key={`${group.panel ?? ""}-${group.sampled_on}`} className="min-w-0 space-y-2 rounded-xl border border-border bg-surface p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h3 className="font-semibold text-foreground">{panelLabel(group.panel)}</h3>
              <span className="text-sm text-muted">{fill(s.sampledOn, { date: formatDate(group.sampled_on) })}</span>
            </div>
            <ResultsTable rows={group.rows} variant="latest" previous={previous} />
          </section>
        ))
      )}
    </section>
  );
}

function OutOfRangeToggle({ active }: { active: boolean }) {
  const options = [
    { href: "/estudios", label: s.showAll, selected: !active },
    { href: "/estudios?out=1", label: s.onlyOutOfRange, selected: active },
  ];
  return (
    <nav aria-label={s.filterLabel} className="flex flex-wrap gap-2 text-sm">
      {options.map((option) => (
        <Link
          key={option.href}
          href={option.href}
          scroll={false}
          aria-current={option.selected ? "page" : undefined}
          className={`inline-flex min-h-11 items-center rounded-full border px-4 py-2.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-ring ${
            option.selected
              ? "border-accent bg-accent text-on-accent"
              : "border-border bg-surface text-muted hover:bg-surface-muted hover:text-foreground"
          }`}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}
