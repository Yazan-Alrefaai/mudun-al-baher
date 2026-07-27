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

/**
 * Pages that must not sit behind the curtain.
 *
 * The preloader is a piece of theatre for the front door. On a 404 it is a
 * second of black before an apology, so that route opts out — and because
 * React runs a child's effects before its parent's, the flag is set before the
 * preloader's own effect ever looks at it.
 */
let skipped = false;

export function skipPreloader() {
  skipped = true;
}

export function preloaderSkipped() {
  return skipped;
}
