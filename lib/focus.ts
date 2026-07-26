"use client";

import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/**
 * Keeps Tab inside an overlay while it is open, moves focus into it on open,
 * and hands focus back to whatever opened it on close.
 *
 * `onEscape` is held in a ref so an inline arrow function in the caller does
 * not re-run the effect on every render — that would re-focus the first item
 * and fire the restore path mid-interaction.
 */
export function useFocusTrap(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  onEscape?: () => void,
) {
  const escape = useRef(onEscape);
  escape.current = onEscape;

  useEffect(() => {
    if (!active) return;
    const restoreTo = document.activeElement as HTMLElement | null;

    const items = () =>
      Array.from(ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(
        (el) => el.offsetWidth > 0 || el.offsetHeight > 0,
      );

    // the overlay animates in, so wait a beat for it to be laid out
    const id = window.setTimeout(() => items()[0]?.focus(), 80);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        escape.current?.();
        return;
      }
      if (e.key !== "Tab") return;

      const list = items();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      const current = document.activeElement;
      const inside = ref.current?.contains(current ?? null);

      if (e.shiftKey && (current === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (current === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener("keydown", onKey);
      restoreTo?.focus?.();
    };
  }, [ref, active]);
}
