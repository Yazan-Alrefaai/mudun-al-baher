"use client";

import { LazyMotion } from "motion/react";
import dynamic from "next/dynamic";
import { LangProvider } from "@/lib/i18n";
import Preloader from "./Preloader";
import SmoothScroll from "./SmoothScroll";
import SkipLink from "./ui/SkipLink";
import Chrome from "./ui/Chrome";
import TrackClicks from "./TrackClicks";

/**
 * The custom cursor and the scroll bar are decoration that nobody misses for
 * the first second. Splitting them out keeps their motion code off the startup
 * chunk, so hydration finishes sooner and the preloader wordmark — which is the
 * LCP element — paints without competing for the main thread.
 */
const Cursor = dynamic(() => import("./Cursor"), { ssr: false });
const ScrollProgress = dynamic(() => import("./ui/Reveal").then((m) => m.ScrollProgress), {
  ssr: false,
});
// Nothing of the booking composer is needed until someone asks to book, and it
// is the only part of the page that ships a form.
const ReserveDialog = dynamic(() => import("./ReserveDialog"), { ssr: false });

/**
 * The animation engine, fetched after the document is interactive.
 *
 * Components render `m.*` rather than `motion.*`, which ships a small core and
 * leaves the DOM animation features to this import. `strict` makes the mistake
 * loud: a stray `motion.div` throws instead of silently pulling the full
 * bundle back onto the critical path.
 */
const loadMotionFeatures = () => import("motion/react").then((mod) => mod.domAnimation);

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <LangProvider>
        <SmoothScroll>
          <SkipLink />
          <Preloader />
          <TrackClicks />
          <Chrome>
            <ScrollProgress />
            <Cursor />
          </Chrome>
          <div className="grain" />
          <div className="vignette" />
          {children}
          <ReserveDialog />
        </SmoothScroll>
      </LangProvider>
    </LazyMotion>
  );
}
