"use client";

import * as m from "motion/react-m";
import { AnimatePresence } from "motion/react";
import { useRef, useState } from "react";
import { A11Y, MENU } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import { Reveal, SectionHead, SplitWords } from "./ui/Reveal";

const EASE = [0.16, 1, 0.3, 1] as const;

export default function MenuSection() {
  const { t, lang } = useLang();
  const [active, setActive] = useState(0);
  const category = MENU[active];
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  /** Roving tabindex: one tab stop for the rail, arrows move between tabs. */
  const onRailKey = (e: React.KeyboardEvent) => {
    const forward = lang === "ar" ? "ArrowLeft" : "ArrowRight";
    const back = lang === "ar" ? "ArrowRight" : "ArrowLeft";
    let next = active;
    if (e.key === forward) next = (active + 1) % MENU.length;
    else if (e.key === back) next = (active - 1 + MENU.length) % MENU.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = MENU.length - 1;
    else return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <section id="menu" className="section-pad relative overflow-hidden bg-surface-1">
      <span
        aria-hidden
        data-decorative
        className="display pointer-events-none absolute -top-8 end-[-3vw] text-[24vw] leading-none text-cream/[0.02] select-none"
      >
        {t("سمك", "fish")}
      </span>

      <div className="shell relative">
        <div className="flex flex-wrap items-end justify-between gap-10">
          <SectionHead
            index="03"
            label={t("القائمة", "The Menu")}
            title={
              <h2 className="display max-w-[18ch] text-[clamp(2.3rem,5.4vw,4.8rem)] text-cream">
                <SplitWords text={t("ما نطبخه اليوم", "What we cook today")} />
              </h2>
            }
          />
          <Reveal delay={0.12}>
            <p className="max-w-[36ch] text-[0.97rem] text-muted">
              {t(
                "الأسماك الكاملة تُوزن وتُسعّر حسب صيد اليوم. باقي الأصناف تُحضّر لحظة طلبها.",
                "Whole fish is weighed and priced by the day's catch. Everything else is prepared to order.",
              )}
            </p>
          </Reveal>
        </div>

        {/* category rail */}
        <div
          role="tablist"
          aria-label={A11Y.menuCategories[lang]}
          onKeyDown={onRailKey}
          className="mt-16 flex flex-wrap items-baseline gap-x-9 gap-y-4 border-b border-line pb-5"
        >
          {MENU.map((cat, i) => (
            <button
              key={cat.name.en}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              role="tab"
              id={`menu-tab-${i}`}
              aria-selected={i === active}
              aria-controls="menu-panel"
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              className={`group relative flex items-baseline gap-2 pb-2 transition-colors duration-500 ${
                i === active ? "text-cream" : "text-faint hover:text-muted"
              }`}
            >
              <span
                className={`micro tabular-nums transition-colors duration-500 ${
                  i === active ? "text-brass-500" : "text-faint"
                }`}
              >
                0{i + 1}
              </span>
              <span className="text-[1.05rem]">{cat.name[lang]}</span>
              {i === active && (
                <m.span
                  layoutId="menu-underline"
                  /* sits on the button, not on the rail's bottom border: the
                     rail wraps to three rows on mobile and the old offset put
                     the underline under the row below */
                  className="absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-brass-700 via-brass-300 to-brass-700"
                  transition={{ duration: 0.6, ease: EASE }}
                />
              )}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <m.div
            key={active}
            id="menu-panel"
            role="tabpanel"
            aria-labelledby={`menu-tab-${active}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.55, ease: EASE }}
            className="mt-12"
          >
            {category.note && (
              <p className="micro mb-10 max-w-[60ch] text-brass-300/80">{category.note[lang]}</p>
            )}

            <div className="grid gap-x-24 md:grid-cols-2">
              {category.items.map((dish, i) => (
                <m.article
                  key={dish.name.en}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: i * 0.05, ease: EASE }}
                  className="group relative border-b border-line py-6"
                >
                  {/* row hover wash */}
                  <span className="pointer-events-none absolute inset-x-[-1.25rem] inset-y-0 origin-left scale-x-0 bg-linear-to-r from-brass-500/[0.07] to-transparent transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100 rtl:origin-right" />

                  <div className="relative flex items-baseline">
                    <h3 className="display-sm flex items-baseline gap-2.5 text-[1.42rem] text-cream transition-colors duration-500 group-hover:text-brass-300">
                      {dish.name[lang]}
                      {dish.star && (
                        <span className="text-[0.55rem] text-brass-500" title={t("طبق مميز", "Signature")}>
                          ✦
                        </span>
                      )}
                    </h3>
                    {/* leader dots only earn their place when they lead to a
                        price — 34 of the 42 dishes have none yet */}
                    {dish.price?.[lang] && (
                      <>
                        <span className="leader" />
                        <span className="micro shrink-0 text-brass-500/90">{dish.price[lang]}</span>
                      </>
                    )}
                  </div>

                  {dish.desc && (
                    <p className="relative mt-2 max-w-[46ch] text-[0.93rem] leading-relaxed text-muted">
                      {dish.desc[lang]}
                    </p>
                  )}
                </m.article>
              ))}
            </div>
          </m.div>
        </AnimatePresence>

        {/* The whole card, for paper only. On screen the tabs are the better
            interface; printed, one category out of six is a torn-out page. */}
        <div className="hidden print:block">
          {MENU.map((cat) => (
            <section key={cat.name.en} className="mt-8">
              <h3 className="display-sm text-[1.5rem]">{cat.name[lang]}</h3>
              {cat.note && <p className="micro mt-1">{cat.note[lang]}</p>}
              <ul className="mt-3 list-none p-0">
                {cat.items.map((dish) => (
                  <li key={dish.name.en} className="flex items-baseline py-1">
                    <span>
                      {dish.name[lang]}
                      {dish.star && " ✦"}
                    </span>
                    {dish.price?.[lang] && (
                      <>
                        <span className="leader" />
                        <span className="shrink-0">{dish.price[lang]}</span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <Reveal>
          <p className="micro mt-14 text-faint">
            {t(
              "✦ أطباق يوصي بها المطبخ · بعض الأصناف حسب الموسم والصيد",
              "✦ recommended by the kitchen · some items depend on the season and the catch",
            )}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
