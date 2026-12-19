// Shared Tailwind class strings for the app screens (semantic tokens only).
export const inputClass =
  "w-full rounded-lg border border-input-border bg-surface px-3 py-2 text-base text-foreground placeholder:text-placeholder outline-none focus:border-ring focus:ring-1 focus:ring-ring sm:text-sm";

export const labelClass = "flex flex-col gap-1 text-sm font-medium text-foreground";

export const primaryButtonClass =
  "inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2 font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60";

export const secondaryButtonClass =
  "inline-flex items-center justify-center rounded-lg border border-border bg-surface px-4 py-2 font-medium text-foreground hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60";

export const dangerButtonClass =
  "inline-flex items-center justify-center rounded-lg border border-danger px-4 py-2 font-medium text-danger hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60";

/** Positive action that opens a confirmation step (the step itself uses the filled primary button). */
export const accentOutlineButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border-2 border-accent bg-surface px-4 py-2 font-medium text-accent hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60";

/** Quiet destructive action: danger text without a button frame, still a full 44 px tap target. */
export const dangerTextButtonClass =
  "inline-flex min-h-11 items-center justify-center rounded-lg px-3 text-sm font-medium text-danger hover:bg-surface-muted hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60";

/** "← Back" style links; tall enough to tap comfortably on phones. */
export const backLinkClass =
  "inline-flex min-h-11 items-center text-sm text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";

/** Card-style `<details>`: the summary carries the padding so the whole header is tappable. */
export const detailsClass = "rounded-xl border border-border bg-surface";
export const summaryClass =
  "min-h-11 cursor-pointer rounded-xl p-4 font-medium text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";
export const detailsBodyClass = "px-4 pb-4";

/** Full-row link inside a dashboard list: 44 px tall, bleeds into the panel padding so the hover fills the row. */
export const listRowLinkClass =
  "-mx-2 flex min-h-11 rounded-lg px-2 py-2 hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

// ---- Form and page layout rules (shared by the personal and organization panels) ----

/** Vertical rhythm between a page header and its content, and between cards. */
export const pageClass = "space-y-6";

/**
 * Form column: the page's whole width, left-aligned with the page title. Its fields go in a `FieldGrid`
 * (`ui/field-grid.tsx`), so they share the width in columns instead of stretching across it.
 */
export const formColumnClass = "flex w-full min-w-0 flex-col gap-6";
/** Fields (or related field rows) of one section. */
export const fieldStackClass = "flex flex-col gap-4";
/** Related short fields share one row and wrap on narrow screens. */
export const fieldRowClass = "flex flex-wrap items-start gap-4";

/** One field: label above the input, 6 px apart. Width goes on this wrapper so the label and hint stay with the input. */
export const fieldClass = "flex min-w-0 flex-col gap-1.5 text-sm font-medium text-foreground";
const fieldWidths = {
  /** Numbers and codes: weight, dose, hours, currency. */
  short: "w-full sm:w-32",
  /** Dates and short selects. */
  select: "w-full sm:w-44",
  /** Medium text: breed, active ingredient, microchip, slug, WhatsApp, Instagram. */
  medium: "w-full sm:w-80",
  /** Long text: name, notes, address. */
  full: "w-full",
} as const;
export type FieldWidth = keyof typeof fieldWidths;
/** A `FieldGrid` field that takes its whole row: long text such as notes. */
export const fieldSpanFullClass = "@lg:col-span-full";
/** A `FieldGrid` field two columns wide on a wide page, such as a short text area beside a field. */
export const fieldSpanTwoClass = "@3xl:col-span-2";
/** Class for a field's label wrapper: `<label className={field("short")}>`. */
export const field = (width: FieldWidth) => `${fieldClass} ${fieldWidths[width]}`;
/** Help text under an input. */
export const hintClass = "text-xs font-normal text-muted";

/** Section card: a titled group of fields or content. */
export const cardClass = "rounded-xl border border-border bg-surface p-4 sm:p-5";
export const dangerCardClass = "rounded-xl border border-danger bg-surface p-4 sm:p-5";

/** Row under the last field: the primary action first, secondary actions next to it. */
export const formActionsClass = "flex flex-wrap items-center gap-3";
/** Primary submit: full width on phones, its own width from `sm`. */
export const submitButtonClass = `${primaryButtonClass} min-h-11 w-full sm:w-auto`;
