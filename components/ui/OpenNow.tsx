"use client";

import { useEffect, useState } from "react";
import { RESTAURANT, isOpenNow } from "@/lib/content";
import { useLang } from "@/lib/i18n";

/**
 * Live open/closed chip, evaluated in Damascus time.
 * Computed after mount so the static HTML never disagrees with the client.
 */
export default function OpenNow({ withHours = false }: { withHours?: boolean }) {
  const { t, lang } = useLang();
  const [open, setOpen] = useState<boolean | null>(null);

  useEffect(() => {
    setOpen(isOpenNow());
    const id = window.setInterval(() => setOpen(isOpenNow()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  if (open === null) return <span className="micro text-faint">{RESTAURANT.hours[lang]}</span>;

  return (
    <span className="micro inline-flex items-center gap-2.5 text-muted">
      <span className="relative flex h-1.5 w-1.5">
        <span
          className={`absolute inset-0 rounded-full ${open ? "bg-emerald-400" : "bg-brass-700"}`}
        />
        {open && (
          <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-70" />
        )}
      </span>
      {open ? t("مفتوح الآن", "Open now") : t("مغلق الآن", "Closed now")}
      {withHours && <span className="text-faint">· {RESTAURANT.hours[lang]}</span>}
    </span>
  );
}
