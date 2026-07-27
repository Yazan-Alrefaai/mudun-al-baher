"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics";

/**
 * One delegated listener instead of an onClick on every phone number.
 *
 * The links that matter are scattered across the header, the hero, Visit, the
 * footer and the 404, and they are the whole point of the site — a call, a
 * WhatsApp message, or directions. Delegation means a link added later is
 * counted without anybody remembering to wire it.
 */
export default function TrackClicks() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement | null)?.closest?.("a");
      const href = link?.getAttribute("href");
      if (!href) return;

      if (href.startsWith("tel:")) track("call_click");
      else if (href.includes("wa.me")) track("whatsapp_click");
      else if (href.includes("google.com/maps") || href.includes("maps.app.goo.gl")) {
        track("maps_click");
      }
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
