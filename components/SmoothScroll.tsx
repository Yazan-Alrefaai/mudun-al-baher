"use client";

import type Lenis from "lenis";
import { useEffect } from "react";
import { lenisScrollTo, registerLenis } from "@/lib/lenis";

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lenis: Lenis | null = null;
    let frame = 0;
    let cancelled = false;

    /* Lenis is ~20 KiB that changes nothing until the visitor scrolls, and the
       preloader holds the page still for the first beat anyway. Importing it
       after first paint takes it off the startup chunk; native scrolling works
       perfectly in the gap. */
    if (!reduce) {
      import("lenis").then(({ default: LenisCtor }) => {
        if (cancelled) return;
        lenis = new LenisCtor({
          duration: 1.15,
          smoothWheel: true,
          wheelMultiplier: 0.92,
          touchMultiplier: 1.5,
        });
        registerLenis(lenis);
        const raf = (time: number) => {
          lenis?.raf(time);
          frame = requestAnimationFrame(raf);
        };
        frame = requestAnimationFrame(raf);
      });
    }

    const onClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement | null)?.closest?.<HTMLAnchorElement>('a[href^="#"]');
      const href = anchor?.getAttribute("href");
      if (!href || href === "#") return;
      const target = document.getElementById(href.slice(1));
      if (!target) return;
      e.preventDefault();
      lenisScrollTo(target);
    };
    document.addEventListener("click", onClick);

    return () => {
      cancelled = true;
      document.removeEventListener("click", onClick);
      if (frame) cancelAnimationFrame(frame);
      lenis?.destroy();
      registerLenis(null);
    };
  }, []);

  return <>{children}</>;
}
