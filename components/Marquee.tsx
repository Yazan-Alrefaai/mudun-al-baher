"use client";

import { MARQUEE } from "@/lib/content";
import { useLang } from "@/lib/i18n";

export default function Marquee() {
  const { lang } = useLang();
  const row = [...MARQUEE, ...MARQUEE];

  return (
    <div data-print="hide" className="relative overflow-hidden border-y border-line bg-surface-1 py-7">
      <div className="marquee-track">
        {row.map((item, i) => (
          <span key={i} className="flex shrink-0 items-center">
            <span className="display px-9 text-2xl text-cream/65 md:px-14 md:text-[2.4rem]">
              {item[lang]}
            </span>
            <span className="text-[0.5rem] text-brass-500">✦</span>
          </span>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 start-0 w-28 bg-linear-to-r from-ink to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 end-0 w-28 bg-linear-to-l from-ink to-transparent" />
    </div>
  );
}
