"use client";

import { useEffect, useState } from "react";
import { track } from "./analytics";

/**
 * One signal for "open the booking composer", shaped like lib/stage.ts.
 *
 * Every Reserve control on the page — header, hero, Visit, the floating button —
 * calls `openReserve()`. A context would mean wrapping the tree and re-rendering
 * it on every open; this is two functions and a Set.
 */
let open = false;
const listeners = new Set<(v: boolean) => void>();

function emit() {
  listeners.forEach((fn) => fn(open));
}

export function openReserve() {
  if (open) return;
  open = true;
  track("reserve_open");
  emit();
}

export function closeReserve() {
  if (!open) return;
  open = false;
  emit();
}

export function useReserveOpen() {
  const [value, setValue] = useState(open);
  useEffect(() => {
    setValue(open);
    listeners.add(setValue);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return value;
}
