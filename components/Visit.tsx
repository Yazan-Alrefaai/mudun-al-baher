"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { EVENTS, RESTAURANT, waLink } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import { asset } from "@/lib/asset";
import { Magnetic, Reveal, SectionHead, SplitWords } from "./ui/Reveal";
import OpenNow from "./ui/OpenNow";

export default function Visit() {
  const { t, lang } = useLang();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const bgY = useTransform(scrollYProgress, [0, 1], ["-14%", "14%"]);

  const rows = [
    {
      label: { ar: "الموقع", en: "Location" },
      value: RESTAURANT.address[lang],
      href: RESTAURANT.maps,
      cta: { ar: "الخريطة", en: "Map" },
    },
    { label: { ar: "أوقات العمل", en: "Hours" }, value: RESTAURANT.hours[lang] },
    {
      label: { ar: "الهاتف", en: "Phone" },
      value: RESTAURANT.phones.join("  ·  "),
      href: `tel:+${RESTAURANT.whatsapp}`,
      ltr: true,
      cta: { ar: "اتصال", en: "Call" },
    },
    {
      label: { ar: "إنستغرام", en: "Instagram" },
      value: "@mudun_albaher",
      href: RESTAURANT.instagram,
      ltr: true,
      cta: { ar: "متابعة", en: "Follow" },
    },
  ];

  return (
    /* `isolate` is required: without a stacking context here the -z-10 backdrop
       falls into the root's negative layer and paints behind body's background. */
    <section id="visit" ref={ref} className="section-pad relative isolate overflow-hidden">
      <motion.div className="absolute inset-0 -z-10" style={{ y: bgY }}>
        <img
          src={asset("/images/tables-window.jpg")}
          alt=""
          aria-hidden
          className="h-[128%] w-full object-cover opacity-40"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-linear-to-b from-ink via-ink/88 to-ink" />
        <div className="absolute inset-0 bg-sea-900/30 mix-blend-color" />
      </motion.div>

      <div className="shell">
        <div className="grid gap-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-24">
          <div>
            <SectionHead
              index="05"
              label={t("الحجز", "Reserve")}
              title={
                <h2 className="display text-[clamp(2.6rem,7vw,6.2rem)] text-cream">
                  <SplitWords text={t("طاولتكم جاهزة", "Your table is ready")} />
                </h2>
              }
            />

            <Reveal delay={0.14}>
              <div className="mt-8">
                <OpenNow withHours />
              </div>
            </Reveal>

            <Reveal delay={0.2}>
              <p className="lede mt-7 max-w-[44ch]">
                {t(
                  "اكتب لنا على واتساب أو اتصل مباشرة — نرتّب لك الطاولة والمناسبة.",
                  "Message us on WhatsApp or call directly — we will arrange the table and the occasion.",
                )}
              </p>
            </Reveal>

            <Reveal delay={0.26}>
              <div className="mt-11 flex flex-wrap items-center gap-5">
                <Magnetic>
                  <a
                    href={waLink()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-solid micro px-9 py-4"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
                      <path d="M12 2a10 10 0 0 0-8.7 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5 0-1.9-.2-4-1.9-2.1-1.8-2.7-3.4-2.9-3.9-.1-.5.3-1.5.8-1.9.2-.2.4-.2.6-.2h.5c.2 0 .4 0 .5.4l.7 1.7c.1.2 0 .4-.1.5l-.4.5c-.1.1-.2.3-.1.5.2.4.7 1.2 1.4 1.8.9.8 1.6 1 1.9 1.1.2.1.4 0 .5-.1l.6-.7c.1-.2.3-.2.5-.1l1.6.8c.2.1.3.2.3.4 0 .1 0 .5-.1.7Z" />
                    </svg>
                    {t("احجز على واتساب", "Book on WhatsApp")}
                  </a>
                </Magnetic>

                <Magnetic strength={0.18}>
                  <a href={`tel:+${RESTAURANT.whatsapp}`} className="btn btn-ghost micro px-9 py-4">
                    {t("اتصل بنا", "Call us")}
                  </a>
                </Magnetic>
              </div>
            </Reveal>
          </div>

          {/* events card */}
          <Reveal delay={0.2} className="self-end">
            <div className="relative border border-line bg-surface-2/60 p-9 backdrop-blur-xl">
              <span className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-brass-500 to-transparent" />
              <h3 className="display-sm text-[1.7rem] text-cream">{EVENTS.title[lang]}</h3>
              <p className="mt-4 text-[0.97rem] text-muted">{EVENTS.body[lang]}</p>
              <a
                href={waLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="micro link-line mt-7 inline-flex items-center gap-2 text-brass-300"
              >
                {t("تواصلوا معنا", "Get in touch")}
                <span>→</span>
              </a>
            </div>
          </Reveal>
        </div>

        {/* info rows */}
        <div className="mt-[clamp(64px,9vh,128px)] border-t border-line">
          {rows.map((row, i) => {
            const inner = (
              <div className="grid grid-cols-1 items-baseline gap-2 py-7 md:grid-cols-[210px_1fr_auto]">
                <span className="micro text-brass-500/85">{row.label[lang]}</span>
                <span
                  className="text-[1.05rem] text-cream/90 transition-colors duration-500 group-hover:text-brass-300"
                  dir={row.ltr ? "ltr" : undefined}
                >
                  {row.value}
                </span>
                {row.cta && (
                  <span className="micro text-faint transition-colors duration-500 group-hover:text-brass-300">
                    {row.cta[lang]} ↗
                  </span>
                )}
              </div>
            );
            return (
              <Reveal key={row.label.en} delay={i * 0.07} className="border-b border-line">
                {row.href ? (
                  <a
                    href={row.href}
                    target={row.href.startsWith("http") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className="group block"
                  >
                    {inner}
                  </a>
                ) : (
                  <div className="group">{inner}</div>
                )}
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
