import Script from "next/script";
import { ANALYTICS_DOMAIN } from "@/lib/analytics";

/**
 * Renders nothing at all until the owner has an analytics domain.
 *
 * `afterInteractive` rather than `beforeInteractive`: a counter must never sit
 * in front of the first paint of the page it is counting.
 */
export default function Analytics() {
  if (!ANALYTICS_DOMAIN) return null;

  return (
    <Script
      src="https://plausible.io/js/script.tagged-events.js"
      data-domain={ANALYTICS_DOMAIN}
      strategy="afterInteractive"
    />
  );
}
