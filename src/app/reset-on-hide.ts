/**
 * Form `ref` that discards what was typed when the user navigates away: visited routes stay
 * mounted (hidden), and React detaches their refs on hide.
 *
 * It is one shared function on purpose. An inline arrow would be a new ref on every render, so
 * React would reset the form each time it re-renders, for example to show a validation error.
 */
export function resetOnHide(form: HTMLFormElement | null) {
  return () => form?.reset();
}
