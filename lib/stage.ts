"use client";

import { useEffect, useState } from "react";

/**
 * One signal for "the curtain is going up".
 * The preloader fires it; the hero copy and the 3D swim-in both listen, so the
 * opening sequence stays in step instead of relying on guessed delays.
 */
let ready = false;
const listeners = new Set<() => void>();

export function markStageReady() {
  if (ready) return;
  ready = true;
  listeners.forEach((fn) => fn());
}

export function useStageReady() {
  const [value, setValue] = useState(ready);
  useEffect(() => {
    if (ready) {
      setValue(true);
      return;
    }
    const fn = () => setValue(true);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return value;
}

export function onStageReady(fn: () => void) {
  if (ready) {
    fn();
    return () => {};
  }
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
