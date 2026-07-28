"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { track } from "./analytics";
import { DOC_TITLE, LANG_ANNOUNCEMENT } from "./content";

export type Lang = "ar" | "en";

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggle: () => void;
  /** t("عربي", "English") */
  t: (ar: string, en: string) => string;
};

const LangCtx = createContext<Ctx>({
  lang: "ar",
  setLang: () => {},
  toggle: () => {},
  t: (ar) => ar,
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("ar");
  /** stays empty on first paint so the switch is announced, not the default */
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("mab-lang");
      if (saved === "ar" || saved === "en") setLang(saved);
    } catch {
      /* storage blocked — keep default */
    }
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = DOC_TITLE[lang];
    try {
      window.localStorage.setItem("mab-lang", lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const t = useCallback((ar: string, en: string) => (lang === "ar" ? ar : en), [lang]);
  const toggle = useCallback(
    () =>
      setLang((l) => {
        const next = l === "ar" ? "en" : "ar";
        setAnnouncement(LANG_ANNOUNCEMENT[next]);
        track("lang_switch", { to: next });
        return next;
      }),
    [],
  );

  return (
    <LangCtx.Provider value={{ lang, setLang, toggle, t }}>
      {children}
      {/* the toggle swaps every string on the page at once, which is silent to
          a screen reader without this */}
      <p aria-live="polite" lang={lang} className="sr-only">
        {announcement}
      </p>
    </LangCtx.Provider>
  );
}

export const useLang = () => useContext(LangCtx);
