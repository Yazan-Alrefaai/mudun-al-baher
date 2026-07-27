"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { useLang } from "@/lib/i18n";
import type { ImageName } from "@/lib/images";
import Picture from "./Picture";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * `useReducedMotion()` reads the media query synchronously in the browser but
 * is always false during the static export, so branching on it directly makes
 * the first client render disagree with the prerendered HTML — React 19 treats
 * that as a hard hydration failure (#418). Deferring by one commit costs a
 * single frame and keeps the console clean.
 */
function useReducedMotionAfterMount() {
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted && Boolean(reduce);
}

export function Reveal({
  children,
  delay = 0,
  y = 26,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reduce = useReducedMotionAfterMount();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 1.05, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

const WORD = {
  hidden: { y: "118%", opacity: 0 },
  shown: { y: "0%", opacity: 1 },
};

/**
 * Word-by-word mask reveal. Splits on spaces only — never letters, so Arabic
 * letter-joining stays intact.
 *
 * Two things here are load-bearing:
 *
 * 1. The viewport trigger lives on the *outer* span. Putting it on the masked
 *    word would deadlock: the word starts translated fully outside its
 *    overflow-hidden parent, an IntersectionObserver reports ratio 0 for a
 *    fully clipped element, so it would never be considered in view and would
 *    never come back.
 * 2. The space between words is a text node *between* the inline-block masks,
 *    not inside them. A trailing space at the end of an inline-block is
 *    trimmed, which is what turned "From the sea" into "Fromthesea".
 */
export function SplitWords({
  text,
  className,
  delay = 0,
  stagger = 0.075,
  play,
}: {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  /** when provided, animation is driven by this flag instead of the viewport */
  play?: boolean;
}) {
  const reduce = useReducedMotionAfterMount();
  if (reduce) return <span className={className}>{text}</span>;

  const words = text.split(" ");

  return (
    <motion.span
      className={className}
      initial="hidden"
      {...(play === undefined
        ? { whileInView: "shown" as const, viewport: { once: true, amount: 0.3 } }
        : { animate: play ? "shown" : "hidden" })}
    >
      {words.map((word, i) => (
        <span key={`${word}-${i}`}>
          <span className="inline-block overflow-hidden pb-[0.14em] align-bottom">
            <motion.span
              className="inline-block"
              variants={WORD}
              transition={{ duration: 1.2, delay: delay + i * stagger, ease: EASE }}
            >
              {word}
            </motion.span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </motion.span>
  );
}

/** Numbered section header: 01 — الحكاية */
export function SectionHead({
  index,
  label,
  title,
  className = "",
}: {
  index: string;
  label: string;
  title?: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Reveal>
        <div className="micro mb-7 flex items-center gap-4 text-brass-500">
          <span className="tabular-nums text-brass-600">{index}</span>
          <span className="inline-block h-px w-10 bg-line-strong" />
          <span>{label}</span>
        </div>
      </Reveal>
      {title}
    </div>
  );
}

const WIPE = {
  hidden: { clipPath: "inset(0 0 100% 0)" },
  shown: { clipPath: "inset(0 0 0% 0)" },
};
const SETTLE = { hidden: { scale: 1.18 }, shown: { scale: 1 } };

/**
 * Image that uncovers itself with a clip wipe and a slow settle.
 *
 * The viewport trigger sits on an outer wrapper that is never clipped. Chromium
 * folds `clip-path` into the IntersectionObserver rect, so putting the trigger
 * on the wiped element itself made it report ratio 0 forever and the image
 * never appeared.
 */
export function ClipImage({
  name,
  alt,
  className = "",
  ratio = "aspect-4/3",
  sizes = "(min-width: 1024px) 40vw, 92vw",
  delay = 0,
}: {
  name: ImageName;
  alt: string;
  className?: string;
  ratio?: string;
  sizes?: string;
  delay?: number;
}) {
  const reduce = useReducedMotionAfterMount();
  const picture = <Picture name={name} alt={alt} sizes={sizes} className={`w-full object-cover ${ratio}`} />;

  if (reduce) {
    return (
      <div className={`relative overflow-hidden bg-surface-2 ${className}`}>{picture}</div>
    );
  }

  return (
    <motion.div
      className={`relative overflow-hidden bg-surface-2 ${className}`}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, amount: 0.2 }}
    >
      <motion.div variants={WIPE} transition={{ duration: 1.35, delay, ease: EASE }}>
        {/* the settle scales the wrapper, so the <picture> stays a plain element */}
        <motion.div variants={SETTLE} transition={{ duration: 1.9, delay, ease: EASE }}>
          {picture}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

/** Pointer-following wrapper — buttons lean toward the cursor. */
export function Magnetic({ children, strength = 0.24 }: { children: ReactNode; strength?: number }) {
  const reduce = useReducedMotionAfterMount();
  if (reduce) return <>{children}</>;
  return (
    <div
      className="magnetic inline-block"
      style={{ transition: "transform 0.6s cubic-bezier(0.16,1,0.3,1)" }}
      onPointerMove={(e) => {
        const el = e.currentTarget;
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * strength}px, ${
          (e.clientY - r.top - r.height / 2) * strength
        }px)`;
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.transform = "translate(0px, 0px)";
      }}
    >
      {children}
    </div>
  );
}

/** Hairline brass progress bar pinned to the top of the viewport. */
export function ScrollProgress() {
  const { lang } = useLang();
  const { scrollYProgress } = useScroll();
  const width = useSpring(scrollYProgress, { stiffness: 120, damping: 26, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden
      className="fixed top-0 z-[75] h-px w-full bg-linear-to-r from-brass-700 via-brass-300 to-brass-100"
      style={{ scaleX: width, transformOrigin: lang === "ar" ? "right" : "left" }}
    />
  );
}
