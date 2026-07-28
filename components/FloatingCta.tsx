"use client";

import * as m from "motion/react-m";
import { AnimatePresence } from "motion/react";
import { useEffect, useState } from "react";
import { RESERVE } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import { openReserve } from "@/lib/reserve";

export default function FloatingCta() {
  const { lang } = useLang();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 0.8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <m.button
          type="button"
          onClick={openReserve}
          aria-label={RESERVE.title[lang]}
          className="fixed bottom-6 end-6 z-[60] grid h-14 w-14 place-items-center rounded-full bg-[#1f8f5f] shadow-[0_12px_36px_rgba(0,0,0,0.5)] md:hidden"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0, opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <svg viewBox="0 0 24 24" className="h-7 w-7 fill-white">
            <path d="M12 2a10 10 0 0 0-8.7 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5 0-1.9-.2-4-1.9-2.1-1.8-2.7-3.4-2.9-3.9-.1-.5.3-1.5.8-1.9.2-.2.4-.2.6-.2h.5c.2 0 .4 0 .5.4l.7 1.7c.1.2 0 .4-.1.5l-.4.5c-.1.1-.2.3-.1.5.2.4.7 1.2 1.4 1.8.9.8 1.6 1 1.9 1.1.2.1.4 0 .5-.1l.6-.7c.1-.2.3-.2.5-.1l1.6.8c.2.1.3.2.3.4 0 .1 0 .5-.1.7Z" />
          </svg>
        </m.button>
      )}
    </AnimatePresence>
  );
}
