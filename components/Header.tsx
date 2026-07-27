"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { A11Y, NAV, RESTAURANT } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import { openReserve } from "@/lib/reserve";
import { useFocusTrap } from "@/lib/focus";
import { lenisStart, lenisStop } from "@/lib/lenis";
import Picture from "./ui/Picture";
import OpenNow from "./ui/OpenNow";

const EASE = [0.16, 1, 0.3, 1] as const;

export default function Header() {
  const { lang, toggle, t } = useLang();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useFocusTrap(panel, open, () => setOpen(false));

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (open) lenisStop();
    else lenisStart();
  }, [open]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-[70] transition-all duration-700 ${
          solid
            ? "border-b border-line bg-ink/70 py-3 backdrop-blur-2xl"
            : "border-b border-transparent py-7"
        }`}
      >
        <div className="shell flex items-center justify-between gap-8">
          <a href="#top" className="shrink-0" aria-label={RESTAURANT.nameAr}>
            <Picture
              name="logo"
              alt="مدن البحر"
              sizes="120px"
              priority
              placeholder={false}
              className={`w-auto transition-all duration-700 ${solid ? "h-12" : "h-16"}`}
            />
          </a>

          <nav className="hidden items-center gap-10 lg:flex">
            {NAV.map((item, i) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="micro group flex items-baseline gap-2 text-cream/75 transition-colors hover:text-cream"
              >
                <span className="tabular-nums text-[0.62rem] text-brass-600 transition-colors group-hover:text-brass-300">
                  0{i + 1}
                </span>
                <span className="link-line">{item.label[lang]}</span>
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden xl:block">
              <OpenNow />
            </span>

            <button
              onClick={toggle}
              className="micro rounded-full border border-line px-4 py-2 text-brass-300 transition-colors duration-500 hover:border-line-strong hover:text-brass-100"
              /* WCAG 2.5.3: the accessible name has to contain the visible one,
                 so the label starts with the glyph on the button */
              aria-label={t("EN — التبديل إلى الإنجليزية", "ع — switch to Arabic")}
            >
              {lang === "ar" ? "EN" : "ع"}
            </button>

            <button
              type="button"
              onClick={openReserve}
              className="btn btn-solid micro hidden px-6 py-2.5 md:inline-flex"
            >
              {t("احجز", "Reserve")}
            </button>

            <button
              onClick={() => setOpen(true)}
              className="flex h-10 w-10 items-center justify-center lg:hidden"
              aria-label={t("القائمة", "Menu")}
              aria-expanded={open}
              aria-controls="mobile-menu"
            >
              <span className="relative block h-2.5 w-6">
                <span className="absolute inset-x-0 top-0 h-px bg-cream" />
                <span className="absolute inset-x-0 bottom-0 h-px w-4 bg-cream" />
              </span>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={A11Y.mainMenu[lang]}
            className="fixed inset-0 z-[110] bg-ink/97 backdrop-blur-2xl"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.85, ease: EASE }}
          >
            <div className="shell flex h-full flex-col justify-center pt-20">
              <button
                onClick={() => setOpen(false)}
                aria-label={A11Y.closeMenu[lang]}
                className="micro absolute end-[clamp(20px,4.2vw,68px)] top-9 text-muted"
              >
                {t("إغلاق", "Close")}
              </button>

              <nav className="flex flex-col">
                {NAV.map((item, i) => (
                  <motion.a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={() => setOpen(false)}
                    className="group flex items-baseline gap-4 border-b border-line py-5"
                    initial={{ opacity: 0, y: 34 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + i * 0.07, duration: 0.9, ease: EASE }}
                  >
                    <span className="micro tabular-nums text-brass-600">0{i + 1}</span>
                    <span className="display text-[11vw] leading-none text-cream/90 transition-colors group-hover:text-brass-300 md:text-6xl">
                      {item.label[lang]}
                    </span>
                  </motion.a>
                ))}
              </nav>

              <motion.div
                className="mt-12 flex flex-col gap-3"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.55, duration: 0.9 }}
              >
                <OpenNow withHours />
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    openReserve();
                  }}
                  className="text-start text-brass-300"
                >
                  {t("احجز على واتساب", "Book on WhatsApp")}
                </button>
                <a href={`tel:+${RESTAURANT.whatsapp}`} dir="ltr" className="tabular-nums text-muted">
                  {RESTAURANT.phones.join("  ·  ")}
                </a>
                <span className="micro text-faint">{RESTAURANT.address[lang]}</span>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
