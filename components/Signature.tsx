"use client";

import * as m from "motion/react-m";
import { useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { useLang } from "@/lib/i18n";
import Picture from "./ui/Picture";
import { Reveal, SplitWords } from "./ui/Reveal";

export default function Signature() {
  const { t } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.24, 1.02]);
  const y = useTransform(scrollYProgress, [0, 1], ["-7%", "7%"]);
  const textY = useTransform(scrollYProgress, [0, 1], ["34%", "-34%"]);

  return (
    <section ref={ref} data-print="hide" className="relative h-[94svh] overflow-hidden">
      <m.div className="absolute inset-0" style={{ y }}>
        <m.div style={{ scale }} className="h-full w-full">
          <Picture
            name="dish-calamari"
            alt={t("كاليماري مدن البحر", "Mudun Al Baher calamari")}
            sizes="100vw"
            className="h-full w-full object-cover"
          />
        </m.div>
      </m.div>
      <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/50 to-ink/80" />
      {/* the copy sits on the inline-start side, which in RTL is the bright half
          of this photo — so the scrim has to follow the reading direction */}
      <div className="absolute inset-0 bg-linear-to-l from-transparent via-ink/45 to-ink/85 rtl:bg-linear-to-r" />
      <div className="absolute inset-0 bg-sea-900/25 mix-blend-color" />

      <m.div style={{ y: textY }} className="relative z-10 flex h-full items-center">
        <div className="shell">
          <Reveal>
            <p className="micro mb-7 flex items-center gap-4 text-brass-500">
              <span className="tabular-nums text-brass-600">02</span>
              <span className="inline-block h-px w-10 bg-line-strong" />
              {t("طبق الاختصاص", "Signature")}
            </p>
          </Reveal>
          <h2 className="display max-w-[17ch] text-[clamp(2.4rem,6.4vw,5.6rem)] text-cream">
            <SplitWords text={t("كاليماري في صاج حجري", "Calamari in a stone skillet")} />
          </h2>
          <Reveal delay={0.18}>
            <p className="lede mt-8 max-w-[42ch] text-cream/70">
              {t(
                "حلقات طرية مع الثوم والكزبرة والفليفلة الحارة وقطرات الليمون — يُقدَّم وهو ما زال يُطقطق.",
                "Tender rings with garlic, coriander, chilli and a squeeze of lemon — served while it is still sizzling.",
              )}
            </p>
          </Reveal>
        </div>
      </m.div>
    </section>
  );
}
