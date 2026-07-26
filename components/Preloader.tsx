"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { asset } from "@/lib/asset";
import { lenisStart, lenisStop } from "@/lib/lenis";
import { markStageReady } from "@/lib/stage";

/** Assets the first screen actually needs before the curtain lifts. */
const CRITICAL = [asset("/images/logo.png"), asset("/images/interior-hall.jpg")];
const MIN_MS = 1500;

export default function Preloader() {
  const { t } = useLang();
  const reduce = useReducedMotion();
  const [pct, setPct] = useState(0);
  const [done, setDone] = useState(false);
  const target = useRef(0);

  useEffect(() => {
    if (reduce) {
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
        <motion.div
          className="fixed inset-0 z-[140] overflow-hidden bg-ink"
          exit={{ opacity: 1 }}
          transition={{ duration: 1.2 }}
        >
          {/* two panels part like a curtain */}
          <motion.div
            className="absolute inset-x-0 top-0 h-1/2 bg-ink"
            exit={{ y: "-102%" }}
            transition={{ duration: 1.15, ease: [0.76, 0, 0.24, 1] }}
          />
          <motion.div
            className="absolute inset-x-0 bottom-0 h-1/2 bg-ink"
            exit={{ y: "102%" }}
            transition={{ duration: 1.15, ease: [0.76, 0, 0.24, 1] }}
          />

          <motion.div
            className="absolute inset-0 flex flex-col items-center justify-center"
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.img
              src={asset("/images/logo.png")}
              alt="مدن البحر"
              className="w-[min(250px,56vw)]"
              initial={{ opacity: 0, y: 14, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
            />

            <div className="mt-12 h-px w-[min(320px,58vw)] bg-line">
              <motion.div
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
