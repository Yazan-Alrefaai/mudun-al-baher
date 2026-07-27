"use client";

import { motion, useScroll, useTransform } from "motion/react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { RESTAURANT } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import { openReserve } from "@/lib/reserve";
import { useStageReady } from "@/lib/stage";
import { Magnetic, SplitWords } from "./ui/Reveal";
import OpenNow from "./ui/OpenNow";

const FishScene = dynamic(() => import("./three/FishScene"), { ssr: false });

const EASE = [0.16, 1, 0.3, 1] as const;

export default function Hero() {
  const { t, lang } = useLang();
  const ready = useStageReady();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "42%"]);
  const fade = useTransform(scrollYProgress, [0, 0.72], [1, 0]);
  const blur = useTransform(scrollYProgress, [0, 0.8], ["blur(0px)", "blur(6px)"]);

  /**
   * three.js is ~880 KiB and its scene build costs seconds of main thread. Held
   * back until the curtain is up *and* the browser is idle, so it never
   * competes with first paint — the fish is decoration, not content.
   */
  const [showFish, setShowFish] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const idle = window.requestIdleCallback;
    if (idle) {
      const handle = idle(() => setShowFish(true), { timeout: 2500 });
      return () => window.cancelIdleCallback(handle);
    }
    const timer = window.setTimeout(() => setShowFish(true), 400);
    return () => window.clearTimeout(timer);
  }, [ready]);

  const fadeIn = (delay: number) => ({
    initial: { opacity: 0, y: 18 },
    animate: ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 },
    transition: { duration: 1.1, delay, ease: EASE },
  });

  return (
    <section ref={ref} id="top" className="relative min-h-[100svh] overflow-hidden">
      {/* 3D brass fish */}
      {showFish && <FishScene />}

      {/* light behind the fish + slow underwater drift */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(56% 44% at 50% 42%, rgba(201,161,83,0.17) 0%, rgba(23,80,95,0.10) 46%, rgba(7,8,11,0) 72%)",
        }}
      />
      <div className="caustics" />

      <motion.div
        style={{ y: textY, opacity: fade, filter: blur }}
        className="relative z-10 flex min-h-[100svh] flex-col justify-end pb-[13svh] pt-[24svh]"
      >
        <div className="shell">
          <motion.div className="mb-8 flex flex-wrap items-center gap-x-5 gap-y-3" {...fadeIn(0.15)}>
            <span className="micro text-brass-500">
              {t("مطعم أسماك · دمشق", "Seafood · Damascus")}
            </span>
            <span className="h-px w-10 bg-line-strong" />
            <OpenNow />
          </motion.div>

          <h1 className="display max-w-[16ch] text-[clamp(3rem,9.4vw,8.6rem)]">
            <span className="block text-cream">
              <SplitWords text={t("من البحر", "From the sea")} play={ready} delay={0.28} />
            </span>
            <span className="block">
              <SplitWords
                text={t("إلى طبقك", "to your plate")}
                play={ready}
                delay={0.46}
                className="gold-text italic"
              />
            </span>
          </h1>

          <motion.p className="lede mt-9 max-w-[40ch]" {...fadeIn(0.8)}>
            {t(
              "صيد يومي طازج، مطبخ ساحلي، وقاعة من الحجر والفوانيس فوق دمشق.",
              "A daily catch, a coastal kitchen, and a room of stone and lanterns above Damascus.",
            )}
          </motion.p>

          <motion.div className="mt-11 flex flex-wrap items-center gap-x-8 gap-y-5" {...fadeIn(0.95)}>
            <Magnetic>
              <button
                type="button"
                onClick={openReserve}
                className="btn btn-solid micro group px-8 py-4"
              >
                {t("احجز طاولة", "Reserve a table")}
                <span className="transition-transform duration-500 group-hover:translate-x-1 rtl:group-hover:-translate-x-1">
                  →
                </span>
              </button>
            </Magnetic>

            <a href="#menu" className="micro link-line text-cream/85 hover:text-cream">
              {t("تصفّح القائمة", "Explore the menu")}
            </a>

            <a
              href={`tel:+${RESTAURANT.whatsapp}`}
              className="micro tabular-nums text-muted transition-colors hover:text-brass-300"
              dir="ltr"
            >
              {RESTAURANT.phones[0]}
            </a>
          </motion.div>
        </div>
      </motion.div>

      {/* corner meta */}
      <motion.div
        className="micro absolute bottom-9 end-[clamp(20px,4.2vw,68px)] z-10 hidden max-w-[20ch] text-end text-faint md:block"
        {...fadeIn(1.25)}
      >
        {RESTAURANT.address[lang]}
      </motion.div>

      {/* scroll cue */}
      <motion.div
        className="absolute bottom-9 start-[clamp(20px,4.2vw,68px)] z-10 hidden items-center gap-4 md:flex"
        {...fadeIn(1.3)}
      >
        <span className="micro text-faint">{t("مرّر", "Scroll")}</span>
        <span className="relative block h-10 w-px overflow-hidden bg-line">
          <motion.span
            className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-brass-300 to-transparent"
            animate={{ y: ["-100%", "200%"] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          />
        </span>
      </motion.div>
    </section>
  );
}
