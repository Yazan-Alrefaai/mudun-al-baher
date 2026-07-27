"use client";

import { NAV, RESTAURANT, waLink } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import Picture from "./ui/Picture";

const SOCIALS = [
  {
    label: "Instagram",
    href: RESTAURANT.instagram,
    d: "M12 2c2.7 0 3 0 4.1.1 1 0 1.8.2 2.4.5.7.3 1.2.6 1.7 1.2.6.5.9 1 1.2 1.7.3.6.4 1.4.5 2.4 0 1.1.1 1.4.1 4.1s0 3-.1 4.1c0 1-.2 1.8-.5 2.4-.3.7-.6 1.2-1.2 1.7-.5.6-1 .9-1.7 1.2-.6.3-1.4.4-2.4.5-1.1 0-1.4.1-4.1.1s-3 0-4.1-.1c-1 0-1.8-.2-2.4-.5-.7-.3-1.2-.6-1.7-1.2-.6-.5-.9-1-1.2-1.7-.3-.6-.4-1.4-.5-2.4C2 15 2 14.7 2 12s0-3 .1-4.1c0-1 .2-1.8.5-2.4.3-.7.6-1.2 1.2-1.7.5-.6 1-.9 1.7-1.2.6-.3 1.4-.4 2.4-.5C9 2 9.3 2 12 2Zm0 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4ZM18.4 6.8a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0Z",
  },
  {
    label: "WhatsApp",
    href: waLink(),
    d: "M12 2a10 10 0 0 0-8.7 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5 0-1.9-.2-4-1.9-2.1-1.8-2.7-3.4-2.9-3.9-.1-.5.3-1.5.8-1.9.2-.2.4-.2.6-.2h.5c.2 0 .4 0 .5.4l.7 1.7c.1.2 0 .4-.1.5l-.4.5c-.1.1-.2.3-.1.5.2.4.7 1.2 1.4 1.8.9.8 1.6 1 1.9 1.1.2.1.4 0 .5-.1l.6-.7c.1-.2.3-.2.5-.1l1.6.8c.2.1.3.2.3.4 0 .1 0 .5-.1.7Z",
  },
];

export default function Footer() {
  const { t, lang } = useLang();
  const year = new Date().getFullYear();

  return (
    /* extra bottom padding on mobile so the floating WhatsApp button does not
       land on the opening hours */
    <footer className="relative overflow-hidden border-t border-line bg-ink pt-20 pb-28 md:pb-10">
      <div className="shell">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Picture
              name="logo"
              alt="مدن البحر"
              sizes="150px"
              placeholder={false}
              className="h-20 w-auto opacity-90"
            />
            <p className="mt-7 max-w-[30ch] text-[0.95rem] text-muted">
              {t(
                "مطعم أسماك ومأكولات بحرية في قلب دمشق — صيد طازج يومياً.",
                "A seafood restaurant in the heart of Damascus — a fresh catch every day.",
              )}
            </p>
            <div className="mt-8 flex items-center gap-4">
              {SOCIALS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="grid h-11 w-11 place-items-center rounded-full border border-line transition-all duration-500 hover:border-line-strong hover:bg-brass-500/10"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-brass-300">
                    <path d={s.d} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          <nav className="flex flex-col gap-3">
            <span className="micro mb-2 text-brass-500/85">{t("الأقسام", "Sections")}</span>
            {NAV.map((item) => (
              <a key={item.id} href={`#${item.id}`} className="link-line w-fit text-cream/80 hover:text-cream">
                {item.label[lang]}
              </a>
            ))}
          </nav>

          <div className="flex flex-col gap-3">
            <span className="micro mb-2 text-brass-500/85">{t("تواصل", "Contact")}</span>
            <a href={RESTAURANT.maps} target="_blank" rel="noopener noreferrer" className="max-w-[26ch] text-cream/80 hover:text-brass-300">
              {RESTAURANT.address[lang]}
            </a>
            <a href={`tel:+${RESTAURANT.whatsapp}`} dir="ltr" className="tabular-nums text-cream/80 hover:text-brass-300">
              {RESTAURANT.phones.join("  ·  ")}
            </a>
            <span className="text-muted">{RESTAURANT.hours[lang]}</span>
          </div>
        </div>

        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-7">
          <span className="micro text-faint">
            © {year} {t("مدن البحر · دمشق، سوريا", "Mudun Al Baher · Damascus, Syria")}
          </span>
          <a href="#top" className="micro link-line text-muted hover:text-brass-300">
            {t("إلى الأعلى ↑", "Back to top ↑")}
          </a>
        </div>
      </div>

      {/* oversized wordmark bleeding off the bottom */}
      <span
        aria-hidden
        data-decorative
        className="display pointer-events-none absolute inset-x-0 -bottom-[3.5vw] text-center text-[19vw] leading-none text-cream/[0.022] select-none"
      >
        {t("مدن البحر", "Mudun Al Baher")}
      </span>
    </footer>
  );
}
