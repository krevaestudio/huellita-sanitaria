import { t } from "@/lib/i18n";
import type { DocumentKind } from "./metadata";

export function kindLabel(kind: DocumentKind): string {
  return t.documents.kinds[kind];
}
