import Link from "next/link";
import type { ReactNode } from "react";
import { backLinkClass } from "../styles";

type Props = {
  title: string;
  /** Link above the title ("← Volver"). */
  back?: { href: string; label: string };
  description?: ReactNode;
  /** Primary action of the page, aligned with the title. */
  action?: ReactNode;
  /** Extra classes for the title (e.g. `break-words`). */
  titleClassName?: string;
};

/** Back link, title, optional description and one primary action: the top of every app page. */
export function PageHeader({ title, back, description, action, titleClassName = "" }: Props) {
  return (
    <header className="space-y-1">
      {back && (
        <Link href={back.href} className={backLinkClass}>
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={`text-2xl font-semibold text-foreground ${titleClassName}`}>{title}</h1>
        {action}
      </div>
      {description && <p className="text-sm text-muted">{description}</p>}
    </header>
  );
}
