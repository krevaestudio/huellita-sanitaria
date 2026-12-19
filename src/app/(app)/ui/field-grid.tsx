import type { ReactNode } from "react";

const columnClasses = {
  3: "@lg:grid-cols-2 @3xl:grid-cols-3",
  4: "@lg:grid-cols-2 @4xl:grid-cols-4",
} as const;

/**
 * Fields laid out by the width of their card, not of the screen: one column on phones, two in a narrow
 * column, three (or four short ones) across a wide page. Each field fills its cell; a field that needs
 * more room takes `fieldSpanFullClass` or `fieldSpanTwoClass` from the shared styles.
 */
export function FieldGrid({ columns = 3, children }: { columns?: 3 | 4; children: ReactNode }) {
  return (
    <div className="@container">
      <div className={`grid items-start gap-4 ${columnClasses[columns]}`}>{children}</div>
    </div>
  );
}
