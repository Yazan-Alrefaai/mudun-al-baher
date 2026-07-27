"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { A11Y, GALLERY } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import { useFocusTrap } from "@/lib/focus";
import { lenisStart, lenisStop } from "@/lib/lenis";
import Picture from "./ui/Picture";
import { Reveal, SectionHead, SplitWords } from "./ui/Reveal";

const EASE = [0.16, 1, 0.3, 1] as const;

/** varied mosaic spans so the grid never looks like a spreadsheet */
const SPAN = [
  "md:col-span-7 aspect-16/10",
  "md:col-span-5 aspect-4/5",
  "md:col-span-4 aspect-square",
  "md:col-span-4 aspect-square",
  "md:col-span-4 aspect-square",
  "md:col-span-12 aspect-21/9",
];

export default function Gallery() {
  const { t, lang } = useLang();
  const [open, setOpen] = useState<number | null>(null);
  const dialog = useRef<HTMLDivElement>(null);

  const step = useCallback((dir: number) => {
    setOpen((v) => (v === null ? null : (v + dir + GALLERY.length) % GALLERY.length));
  }, []);

  useFocusTrap(dialog, open !== null);

  useEffect(() => {
    if (open === null) {
      lenisStart();
      return;
    }
    lenisStop();
    // arrow keys follow the reading direction, not the axis
    const forward = lang === "ar" ? "ArrowLeft" : "ArrowRight";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") step(e.key === forward ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, step, lang]);

  return (
    <section id="gallery" className="section-pad">
      <div className="shell">
        <div className="flex flex-wrap items-end justify-between gap-10">
          <SectionHead
            index="04"
            label={t("المكان", "The Room")}
            title={
              <h2 className="display text-[clamp(2.3rem,5.4vw,4.8rem)] text-cream">
                <SplitWords text={t("حجر وفوانيس", "Stone and lanterns")} />
              </h2>
            }
          />
          <Reveal delay={0.1}>
            <p className="max-w-[32ch] text-[0.97rem] text-muted">
              {t(
                "قناطر حجرية، أضواء دافئة، وسقف يحمل هيكل سمكة من الخشب.",
                "Stone arches, warm light, and a wooden fish skeleton across the ceiling.",
              )}
            </p>
          </Reveal>
        </div>

        <ul className="mt-16 grid list-none grid-cols-1 gap-3 p-0 md:grid-cols-12">
          {GALLERY.map((shot, i) => (
            <motion.li
              key={shot.name}
              className={`group relative overflow-hidden bg-surface-2 ${SPAN[i] ?? "md:col-span-4 aspect-4/3"}`}
              initial={{ opacity: 0, clipPath: "inset(12% 0 12% 0)" }}
              whileInView={{ opacity: 1, clipPath: "inset(0% 0 0% 0)" }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 1.25, delay: (i % 3) * 0.09, ease: EASE }}
            >
              {/* a real button, so the tiles are reachable by keyboard */}
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-label={`${A11Y.openImage[lang]}: ${shot.alt[lang]}`}
                className="block h-full w-full cursor-pointer"
                data-cursor
              >
                <Picture
                  name={shot.name}
                  alt={shot.alt[lang]}
                  sizes="(min-width: 768px) 42vw, 92vw"
                  className="h-full w-full object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
                />
                <span className="pointer-events-none absolute inset-0 bg-linear-to-t from-ink/80 via-ink/10 to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
              </button>
              <p
                aria-hidden
                className="pointer-events-none absolute inset-x-5 bottom-5 flex items-baseline gap-3 opacity-0 transition-all duration-700 group-hover:opacity-100"
              >
                <span className="micro tabular-nums text-brass-500">0{i + 1}</span>
                <span className="micro translate-y-2 text-cream transition-transform duration-700 group-hover:translate-y-0">
                  {shot.alt[lang]}
                </span>
              </p>
            </motion.li>
          ))}
        </ul>
      </div>

      <AnimatePresence>
        {open !== null && (
          <motion.div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-label={A11Y.gallery[lang]}
            className="fixed inset-0 z-[120] grid place-items-center bg-ink/96 p-5 backdrop-blur-lg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            onClick={() => setOpen(null)}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(null);
              }}
              aria-label={A11Y.closeGallery[lang]}
              className="micro absolute end-6 top-6 rounded-full border border-line px-5 py-2.5 text-muted transition-colors hover:border-line-strong hover:text-brass-300"
            >
              {t("إغلاق", "Close")}
            </button>

            <motion.div
              key={GALLERY[open].name}
              /* a real box, not display:contents — the scale needs something to
                 transform */
              className="flex items-center justify-center"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.7, ease: EASE }}
            >
              <Picture
                name={GALLERY[open].name}
                alt={GALLERY[open].alt[lang]}
                sizes="92vw"
                priority
                className="max-h-[84vh] max-w-[92vw] object-contain"
              />
            </motion.div>

            <div className="absolute inset-x-0 bottom-8 flex items-center justify-center gap-8">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  step(-1);
                }}
                className="micro text-muted transition-colors hover:text-brass-300"
                aria-label={t("السابق", "Previous")}
              >
                {/* the flex row is already mirrored in RTL, so the glyph has to
                    mirror too or "next" ends up pointing backwards */}
                {t("→", "←")}
              </button>
              <span className="micro tabular-nums text-faint" dir="ltr">
                {String(open + 1).padStart(2, "0")} / {String(GALLERY.length).padStart(2, "0")}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  step(1);
                }}
                className="micro text-muted transition-colors hover:text-brass-300"
                aria-label={t("التالي", "Next")}
              >
                {t("←", "→")}
              </button>
            </div>

            {/* px clears the close button in the same corner band */}
            <span className="micro absolute inset-x-0 top-8 px-32 text-center text-cream/70">
              {GALLERY[open].alt[lang]}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
