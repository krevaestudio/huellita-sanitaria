import Link from "next/link";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/medications/dates";
import { fill } from "@/lib/medications/text";
import { ActionForm } from "../medicacion/action-form";
import { completeStudyOrder } from "./actions";
import { CancelOrderButton } from "./cancel-order-button";
import type { DocumentOption, StudyOrder } from "./data";
import { DocumentSelect } from "./fields";
import { accentOutlineButtonClass } from "../styles";

const s = t.studies;

function OrderStatusBadge({ status }: { status: StudyOrder["status"] }) {
  const tone = status === "pending" ? "border-accent text-accent" : "border-border text-muted";
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium ${tone}`}>
      {s.statuses[status]}
    </span>
  );
}

function OrderDetails({ order }: { order: StudyOrder }) {
  const meta = [
    order.requested_on && fill(s.requestedOn, { date: formatDate(order.requested_on) }),
    order.valid_from && fill(s.validFrom, { date: formatDate(order.valid_from) }),
    order.requested_by && fill(s.requestedBy, { name: order.requested_by }),
  ].filter(Boolean);
  return (
    <div className="space-y-2 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-base font-semibold break-words text-foreground">{order.title}</h3>
        <OrderStatusBadge status={order.status} />
      </div>
      {order.studies.length > 0 && (
        <ul className="list-disc space-y-0.5 pl-5 text-foreground">
          {order.studies.map((study) => (
            <li key={study}>{study}</li>
          ))}
        </ul>
      )}
      {meta.length > 0 && <p className="text-muted">{meta.join(" · ")}</p>}
      {order.instructions && <p className="whitespace-pre-line text-foreground">{order.instructions}</p>}
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {order.request_document_id && (
          <Link href={`/documentos/${order.request_document_id}`} className="text-accent hover:underline">
            {s.viewRequest}
          </Link>
        )}
        {order.result_document_id && (
          <Link href={`/documentos/${order.result_document_id}`} className="text-accent hover:underline">
            {s.viewResult}
          </Link>
        )}
      </div>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function PendingOrderCard({
  order,
  documents,
  readOnly,
}: {
  order: StudyOrder;
  documents: readonly DocumentOption[];
  readOnly: boolean;
}) {
  if (readOnly) {
    return (
      <li className="rounded-xl border border-border bg-surface p-4">
        <OrderDetails order={order} />
      </li>
    );
  }
  return (
    <li className="space-y-4 rounded-xl border border-border bg-surface p-4">
      <OrderDetails order={order} />
      {/* Two-step completion: the accent summary opens the form, whose filled button confirms. */}
      <details>
        <summary
          className={`${accentOutlineButtonClass} w-full cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
        >
          <CheckIcon />
          {s.complete}
        </summary>
        <div className="pt-4">
          <ActionForm
            action={completeStudyOrder.bind(null, order.id)}
            submitLabel={s.confirmComplete}
            pendingLabel={s.saving}
            layout="fields"
          >
            <DocumentSelect
              name="result_document_id"
              label={s.orderFields.resultDocument}
              documents={documents}
            />
          </ActionForm>
        </div>
      </details>
      {/* Destructive action kept apart in a footer row so it is never adjacent to the complete action. */}
      <div className="-mx-4 -mb-2 border-t border-border px-2 pt-2">
        <CancelOrderButton id={order.id} />
      </div>
    </li>
  );
}

export function ClosedOrderList({ orders }: { orders: readonly StudyOrder[] }) {
  return (
    <ul className="divide-y divide-border">
      {orders.map((order) => (
        <li key={order.id} className="py-3">
          <OrderDetails order={order} />
        </li>
      ))}
    </ul>
  );
}
