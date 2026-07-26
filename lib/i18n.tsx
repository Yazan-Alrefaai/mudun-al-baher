"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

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
    document.title =
      lang === "ar"
        ? "مدن البحر | مطعم أسماك في دمشق"
        : "Mudun Al Baher | Seafood Restaurant in Damascus";
    try {
      window.localStorage.setItem("mab-lang", lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const t = useCallback((ar: string, en: string) => (lang === "ar" ? ar : en), [lang]);
  const toggle = useCallback(() => setLang((l) => (l === "ar" ? "en" : "ar")), []);

  return <LangCtx.Provider value={{ lang, setLang, toggle, t }}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);
