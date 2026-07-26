"use client";

import { LangProvider } from "@/lib/i18n";
import Cursor from "./Cursor";
import Preloader from "./Preloader";
import SmoothScroll from "./SmoothScroll";
import SkipLink from "./ui/SkipLink";
import { ScrollProgress } from "./ui/Reveal";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LangProvider>
      <SmoothScroll>
        <SkipLink />
        <Preloader />
        <ScrollProgress />
        <Cursor />
        <div className="grain" />
        <div className="vignette" />
        {children}
      </SmoothScroll>
    </LangProvider>
  );
}
