"use client";

import * as m from "motion/react-m";
import { AnimatePresence, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { variant } from "@/lib/images";
import { lenisStart, lenisStop } from "@/lib/lenis";
import { markStageReady, preloaderSkipped } from "@/lib/stage";
import Picture from "./ui/Picture";

/**
 * Assets the first screen actually needs before the curtain lifts.
 *
 * Only the logo: the first screen is the wordmark and the 3D canvas, nothing
 * else. Waiting on interior-hall.jpg held the curtain down for a 150 KiB
 * photograph that does not appear until the gallery, and pushed LCP past 12s.
 *
 * The AVIF variant specifically, so this shares a cache entry with the <picture>
 * below instead of pulling the PNG down a second time. Browsers without AVIF
 * take the onerror path, which counts the same.
 */
const CRITICAL = [variant("logo", "avif")];
const MIN_MS = 1500;

export default function Preloader() {
  const { t } = useLang();
  const reduce = useReducedMotion();
  const [pct, setPct] = useState(0);
  const [done, setDone] = useState(false);
  const target = useRef(0);

  useEffect(() => {
    if (reduce || preloaderSkipped()) {
      setDone(true);
      markStageReady();
      return;
    }

    document.documentElement.style.overflow = "hidden";
    lenisStop();

    // real progress: fonts + critical images, floored by a minimum beat
    const steps = CRITICAL.length + 2;
    let loaded = 0;
    const bump = () => {
      loaded += 1;
      target.current = Math.min(1, loaded / steps);
    };

    CRITICAL.forEach((src) => {
      const img = new Image();
      img.onload = bump;
      img.onerror = bump;
      img.src = src;
    });
    if (document.fonts?.ready) document.fonts.ready.then(bump).catch(bump);
    else bump();

    const start = performance.now();
    let shown = 0;
    let frame = requestAnimationFrame(function tick() {
      const elapsed = performance.now() - start;
      const floor = Math.min(1, elapsed / MIN_MS);
      const goal = Math.min(Math.max(target.current, floor * 0.92), floor);
      shown += (goal - shown) * 0.12;
      setPct(Math.round(shown * 100));

      if (elapsed > MIN_MS && shown > 0.985) {
        setPct(100);
        setDone(true);
        return;
      }
      frame = requestAnimationFrame(tick);
    });

    // never trap the visitor if an asset hangs
    const bail = window.setTimeout(() => setDone(true), 5200);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(bail);
    };
  }, [reduce]);

  useEffect(() => {
    if (!done) return;
    document.documentElement.style.overflow = "";
    window.scrollTo(0, 0);
    lenisStart();
    markStageReady();
  }, [done]);

  return (
    <AnimatePresence>
      {!done && (
        <m.div
          className="fixed inset-0 z-[140] overflow-hidden bg-ink"
          exit={{ opacity: 1 }}
          transition={{ duration: 1.2 }}
        >
          {/* two panels part like a curtain */}
          <m.div
            className="absolute inset-x-0 top-0 h-1/2 bg-ink"
            exit={{ y: "-102%" }}
            transition={{ duration: 1.15, ease: [0.76, 0, 0.24, 1] }}
          />
          <m.div
            className="absolute inset-x-0 bottom-0 h-1/2 bg-ink"
            exit={{ y: "102%" }}
            transition={{ duration: 1.15, ease: [0.76, 0, 0.24, 1] }}
          />

          {/* Scales *down* on the way out. Scaling up made the wordmark a larger
              paint area than its own first paint, so the browser logged a fresh
              LCP candidate mid-curtain and mobile LCP came out at 4.1s for an
              image that had finished loading at 69ms. */}
          <m.div
            className="absolute inset-0 flex flex-col items-center justify-center"
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* The entrance is a CSS animation, not a motion one, because this
                is the LCP element. A JS-driven fade cannot start until React
                has hydrated, which was 3.6s of pure render delay on 4G; a
                keyframe runs as soon as the HTML and CSS land. */}
            <div className="mark-in w-[min(250px,56vw)]">
              <Picture
                name="logo"
                alt="مدن البحر"
                sizes="250px"
                priority
                placeholder={false}
                className="h-auto w-full"
              />
            </div>

            <div className="mt-12 h-px w-[min(320px,58vw)] bg-line">
              <m.div
                className="h-px bg-linear-to-r from-brass-700 via-brass-300 to-brass-100"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="micro mt-5 flex w-[min(320px,58vw)] items-center justify-between text-faint">
              <span>{t("من البحر إلى طبقك", "From the sea to your plate")}</span>
              <span dir="ltr" className="tabular-nums text-brass-300">
                {String(pct).padStart(3, "0")}
              </span>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
