import type Lenis from "lenis";

/**
 * A tiny registry for the single Lenis instance, so any component can pause or
 * resume smooth scrolling (menu overlay, lightbox, preloader) without globals.
 */
let instance: Lenis | null = null;

export function registerLenis(next: Lenis | null) {
  instance = next;
}

export function lenisStop() {
  instance?.stop();
}

export function lenisStart() {
  instance?.start();
}

export function lenisScrollTo(target: HTMLElement, offset = -10) {
  if (instance) instance.scrollTo(target, { offset });
  else target.scrollIntoView({ behavior: "smooth" });
}
