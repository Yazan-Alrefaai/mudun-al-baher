"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { useLang } from "@/lib/i18n";
import { asset } from "@/lib/asset";
import { ClipImage, Reveal, SectionHead, SplitWords } from "./ui/Reveal";

const PRINCIPLES = [
  {
    n: "01",
    title: { ar: "الصيد", en: "The Catch" },
    body: {
      ar: "نختار السمك طازجاً كل صباح ونعرضه على الثلج أمامكم. أنتم تختارون، ونحن نطهو.",
      en: "Fish chosen fresh each morning, laid on ice in front of you. You choose, we cook.",
    },
  },
  {
    n: "02",
    title: { ar: "النار", en: "The Fire" },
    body: {
      ar: "فحم وصاج حجري ونار هادئة. لا شيء يُطهى قبل أن يُطلب، ولا شيء ينتظر.",
      en: "Charcoal, stone skillets, a patient flame. Nothing is cooked before it is ordered.",
    },
  },
  {
    n: "03",
    title: { ar: "الشام", en: "Damascus" },
    body: {
      ar: "حجر وقناطر وضوء فوانيس. نكهات الساحل السوري في قلب المدينة.",
      en: "Stone, arches and lantern light. Coastal Syrian flavour in the heart of the city.",
    },
  },
];

export default function Story() {
  const { t, lang } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], ["-5%", "9%"]);
  const y2 = useTransform(scrollYProgress, [0, 1], ["7%", "-7%"]);

  return (
    <section id="story" ref={ref} className="section-pad relative">
      <div className="shell grid items-center gap-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-24">
        <div>
          <SectionHead
            index="01"
            label={t("الحكاية", "The Story")}
            title={
              <h2 className="display text-[clamp(2.3rem,5.4vw,4.8rem)] text-cream">
                <SplitWords text={t("حيث يلتقي التاريخ بالبحر", "Where history meets the sea")} />
              </h2>
            }
          />

          <Reveal delay={0.1}>
            <div className="my-10 h-px w-32 bg-line-strong" />
          </Reveal>

          <Reveal delay={0.14}>
            <p className="lede max-w-[52ch]">
              {t(
                "وُلد «مدن البحر» من فكرة واحدة: أن يجد أهل دمشق طعم البحر كما هو على الساحل، دون أن يتركوا مدينتهم. جدران من الحجر، قناطر عالية، وضوء فوانيس يتهادى فوق الطاولات.",
                "Mudun Al Baher began with one idea: that Damascus should taste the sea exactly as the coast tastes it, without leaving the city. Stone walls, high arches, and lantern light drifting over the tables.",
              )}
            </p>
          </Reveal>

          <Reveal delay={0.2}>
            <p className="lede mt-6 max-w-[52ch]">
              {t(
                "اختر سمكتك من العرض، وقل لنا كيف تحبها: مشوية على الفحم، مقلية مقرمشة، صيادية، أو سمكة حرة.",
                "Choose your fish from the display and tell us how you like it: over charcoal, crisp-fried, as sayadieh, or samke harra.",
              )}
            </p>
          </Reveal>

          <Reveal delay={0.26}>
            <a href="#menu" className="micro link-line mt-12 inline-flex items-center gap-3 text-cream">
              {t("اكتشف القائمة", "Discover the menu")}
              <span>→</span>
            </a>
          </Reveal>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <motion.div style={{ y: y1 }} className="relative col-span-2">
            <ClipImage
              name="sign"
              alt={t("لافتة مطعم مدن البحر", "The Mudun Al Baher sign")}
              ratio="aspect-4/3"
              sizes="(min-width: 1024px) 46vw, 92vw"
            />
            <span className="pointer-events-none absolute inset-3 border border-line" />
          </motion.div>

          <motion.div style={{ y: y2 }}>
            <ClipImage
              name="fresh-catch"
              alt={t("الصيد الطازج", "The fresh catch")}
              ratio="aspect-3/4"
              sizes="(min-width: 1024px) 23vw, 46vw"
              delay={0.08}
            />
          </motion.div>

          <motion.div style={{ y: y1 }} className="mt-10">
            <ClipImage
              name="terrace"
              alt={t("إطلالة المطعم", "The view")}
              ratio="aspect-3/4"
              sizes="(min-width: 1024px) 23vw, 46vw"
              delay={0.16}
            />
          </motion.div>
        </div>
      </div>

      {/* three principles */}
      <div className="shell mt-[clamp(72px,10vh,150px)]">
        <div className="grid border-t border-line md:grid-cols-3">
          {PRINCIPLES.map((p, i) => (
            <Reveal
              key={p.n}
              delay={i * 0.1}
              className="group relative border-b border-line px-2 py-10 md:border-s md:px-8 md:first:border-s-0"
            >
              <span className="micro tabular-nums text-brass-600">{p.n}</span>
              <h3 className="display-sm mt-5 text-[1.9rem] text-cream transition-colors duration-500 group-hover:text-brass-300">
                {p.title[lang]}
              </h3>
              <p className="mt-4 max-w-[34ch] text-[0.97rem] text-muted">{p.body[lang]}</p>
              <span className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-brass-500 transition-transform duration-700 group-hover:scale-x-100 rtl:origin-right" />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
