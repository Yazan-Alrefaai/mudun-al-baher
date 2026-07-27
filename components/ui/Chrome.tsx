"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Renders its children once the browser has gone idle.
 *
 * Used for purely decorative chrome (the custom cursor, the scroll progress
 * hairline) so their chunks are fetched and executed after first paint rather
 * than alongside hydration.
 */
export default function Chrome({ children }: { children: ReactNode }) {
  const [awake, setAwake] = useState(false);

  useEffect(() => {
    const idle = window.requestIdleCallback;
    if (idle) {
      const handle = idle(() => setAwake(true), { timeout: 2000 });
      return () => window.cancelIdleCallback(handle);
    }
    const timer = window.setTimeout(() => setAwake(true), 300);
    return () => window.clearTimeout(timer);
  }, []);

  return awake ? <>{children}</> : null;
}
