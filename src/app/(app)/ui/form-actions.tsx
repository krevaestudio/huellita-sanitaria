import type { ReactNode } from "react";
import { formActionsClass } from "../styles";

/** Action row under the last field of a form: primary first, secondary next to it, left-aligned. */
export function FormActions({ children }: { children: ReactNode }) {
  return <div className={formActionsClass}>{children}</div>;
}
