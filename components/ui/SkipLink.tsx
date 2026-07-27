"use client";

import { A11Y } from "@/lib/content";
import { useLang } from "@/lib/i18n";

/**
 * First tab stop on the page. Focuses <main> directly rather than relying on
 * the hash, because SmoothScroll intercepts in-page anchors and Lenis moves the
 * scroll position without moving focus.
 */
export default function SkipLink() {
  const { lang } = useLang();

  return (
    <a
      href="#main"
      onClick={(e) => {
        const main = document.getElementById("main");
        if (!main) return;
        e.preventDefault();
        main.focus();
        main.scrollIntoView();
      }}
      className="micro sr-only focus:not-sr-only focus:fixed focus:start-5 focus:top-5 focus:z-[200] focus:rounded-full focus:bg-brass-300 focus:px-6 focus:py-3 focus:text-ink"
    >
      {A11Y.skipToContent[lang]}
    </a>
  );
}
