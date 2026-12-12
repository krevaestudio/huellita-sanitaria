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
