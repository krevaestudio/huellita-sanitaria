"use client";

import { useEffect, useRef, type FocusEvent, type MouseEvent, type ReactNode } from "react";

type Props = {
  /** Content of the `<summary>` (the trigger). */
  trigger: ReactNode;
  triggerClassName: string;
  panelClassName: string;
  children: ReactNode;
};

/**
 * A `<details>` dropdown: it opens and closes without JavaScript; once hydrated it also closes
 * on an outside click, on Escape, when focus leaves it, and when one of its links or forms is used.
 * The header layout persists across navigations (and Cache Components preserves `<details>` state),
 * so without these the menu would stay open on the next page.
 */
export function MenuDisclosure({ trigger, triggerClassName, panelClassName, children }: Props) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const details = ref.current;
    if (!details) return;

    function onPointerDown(event: PointerEvent) {
      if (details!.open && !details!.contains(event.target as Node)) details!.open = false;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || !details!.open) return;
      const hadFocus = details!.contains(document.activeElement);
      details!.open = false;
      if (hadFocus) details!.querySelector("summary")?.focus();
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function close() {
    if (ref.current) ref.current.open = false;
  }

  function onClick(event: MouseEvent<HTMLElement>) {
    // Runs after <Link> has started its client navigation.
    if ((event.target as Element).closest("a[href]")) close();
  }

  function onBlur(event: FocusEvent<HTMLDetailsElement>) {
    // Only when focus moves to another element (a click on blank panel space blurs with no target).
    const next = event.relatedTarget;
    if (next && !event.currentTarget.contains(next)) close();
  }

  return (
    <details ref={ref} className="group relative" onClick={onClick} onSubmit={close} onBlur={onBlur}>
      <summary className={triggerClassName}>{trigger}</summary>
      <div className={panelClassName}>{children}</div>
    </details>
  );
}
