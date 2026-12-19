import { useId, type ReactNode } from "react";
import { t } from "@/lib/i18n";
import { cardClass, dangerCardClass } from "../styles";

type SectionProps = {
  /** Heading of the card; without one the card is just a container for fields. */
  title?: string;
  description?: ReactNode;
  /** Link or button shown next to the title (for example "Ver todas"). */
  action?: ReactNode;
  className?: string;
  children?: ReactNode;
  tone?: "default" | "danger";
};

/** Titled card used for every group of a page or a form: title, optional description, body. */
export function Section({ title, description, action, className = "", children, tone = "default" }: SectionProps) {
  const titleId = useId();
  return (
    <section aria-labelledby={title ? titleId : undefined} className={`${tone === "danger" ? dangerCardClass : cardClass} space-y-4 ${className}`}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3">
          {title && (
            <h2 id={titleId} className="text-base font-semibold text-foreground">
              {title}
            </h2>
          )}
          {action}
        </header>
      )}
      {description && <p className="-mt-2 text-sm text-muted">{description}</p>}
      {children}
    </section>
  );
}

/** Destructive actions live here, at the bottom of a page, never next to a primary action. */
export function RiskZone({ title = t.riskZone, description, children }: { title?: string; description?: ReactNode; children: ReactNode }) {
  return (
    <Section title={title} description={description} tone="danger">
      {children}
    </Section>
  );
}
