"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import type { ReactNode } from "react";
import { useLang } from "@/lib/i18n";

const EASE = [0.16, 1, 0.3, 1] as const;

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
  const reduce = useReducedMotion();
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

/**
 * Word-by-word mask reveal. Splits on spaces only — never letters, so Arabic
 * letter-joining stays intact.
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
  const reduce = useReducedMotion();
  if (reduce) return <span className={className}>{text}</span>;

  const hidden = { y: "118%", opacity: 0 };
  const shown = { y: "0%", opacity: 1 };

  return (
    <span className={className} aria-label={text}>
      {text.split(" ").map((word, i) => (
        <span key={`${word}-${i}`} className="inline-block overflow-hidden pb-[0.14em] align-bottom">
          <motion.span
            className="inline-block"
            initial={hidden}
            {...(play === undefined
              ? { whileInView: shown, viewport: { once: true, amount: 0.3 } }
              : { animate: play ? shown : hidden })}
            transition={{ duration: 1.2, delay: delay + i * stagger, ease: EASE }}
          >
            {word}
            {" "}
          </motion.span>
        </span>
      ))}
    </span>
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
          <span className="tabular-nums text-brass-700">{index}</span>
          <span className="inline-block h-px w-10 bg-line-strong" />
          <span>{label}</span>
        </div>
      </Reveal>
      {title}
    </div>
  );
}

/** Image that uncovers itself with a clip wipe and a slow settle. */
export function ClipImage({
  src,
  alt,
  className = "",
  ratio = "aspect-4/3",
  delay = 0,
}: {
  src: string;
  alt: string;
  className?: string;
  ratio?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={`relative overflow-hidden bg-surface-2 ${className}`}
      initial={reduce ? undefined : { clipPath: "inset(0 0 100% 0)" }}
      whileInView={reduce ? undefined : { clipPath: "inset(0 0 0% 0)" }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 1.35, delay, ease: EASE }}
    >
      <motion.img
        src={src}
        alt={alt}
        loading="lazy"
        className={`w-full object-cover ${ratio}`}
        initial={reduce ? undefined : { scale: 1.18 }}
        whileInView={reduce ? undefined : { scale: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 1.9, delay, ease: EASE }}
      />
    </motion.div>
  );
}

/** Pointer-following wrapper — buttons lean toward the cursor. */
export function Magnetic({ children, strength = 0.24 }: { children: ReactNode; strength?: number }) {
  const reduce = useReducedMotion();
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
      className="fixed top-0 z-[95] h-px w-full bg-linear-to-r from-brass-700 via-brass-300 to-brass-100"
      style={{ scaleX: width, transformOrigin: lang === "ar" ? "right" : "left" }}
    />
  );
}
