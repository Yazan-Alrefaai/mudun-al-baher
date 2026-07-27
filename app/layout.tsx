import type { Metadata, Viewport } from "next";
import { Aref_Ruqaa, IBM_Plex_Sans_Arabic, Instrument_Serif, Inter } from "next/font/google";
import ReactDOM from "react-dom";
import Analytics from "@/components/Analytics";
import Providers from "@/components/Providers";
import { asset } from "@/lib/asset";
import { variant } from "@/lib/images";
import { restaurantJsonLd } from "@/lib/seo";
import "./globals.css";

/**
 * Self-hosted at build time rather than fetched from fonts.googleapis.com. The
 * stylesheet link was two extra round trips on the critical path before a
 * single glyph could paint; this emits subsetted woff2 next to the app and
 * inlines the @font-face rules.
 */
const display = Aref_Ruqaa({
  subsets: ["arabic"],
  weight: "400",
  variable: "--font-display-ar",
  display: "swap",
});
// Arabic subset only. Pulling the Latin one too meant three more preloaded
// woff2 (~55 KiB) competing with the wordmark on the critical path, to style
// the handful of Latin characters an Arabic page shows — a phone number and
// the language toggle, which system-ui renders acceptably.
const bodyAr = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["300", "400", "500"],
  variable: "--font-body-ar",
  display: "swap",
});

// The page renders Arabic first, so the Latin pair is not on the critical path
// — it is needed only after the visitor uses the language toggle.
const displayLatin = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-display-latin",
  display: "swap",
  preload: false,
});
const bodyLatin = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-body-latin",
  display: "swap",
  preload: false,
});

const fontVars = [display, bodyAr, displayLatin, bodyLatin].map((f) => f.variable).join(" ");

/**
 * Origin only — no path. The deploy workflow sets it; asset() supplies the
 * base path, so together they make one correct absolute URL for previews.
 * With your own domain later: NEXT_PUBLIC_SITE_URL=https://mudunalbaher.com
 *
 * The fallback keeps `next build` from warning — and from silently resolving
 * social images against localhost — when someone builds without the variable.
 */
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://yazan-alrefaai.github.io";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "مدن البحر | Mudun Al Baher — مطعم أسماك في دمشق",
  description:
    "مدن البحر — مطعم أسماك ومأكولات بحرية في دمشق، فوق سينما سيتي عند جسر فيكتوريا. صيد طازج يومياً في أجواء دمشقية عريقة.",
  // One page serving both readings, so both hreflang values point at it. Google
  // treats a missing x-default as "guess", and it guesses English.
  alternates: {
    canonical: asset("/"),
    languages: { ar: asset("/"), en: asset("/"), "x-default": asset("/") },
  },
  openGraph: {
    title: "مدن البحر | Mudun Al Baher",
    description: "Historic dining from the sea — fresh seafood in the heart of Damascus.",
    // Pre-rendered at build time by `npm run brand`: a static export cannot run
    // next/og, which needs a server at request time.
    images: [{ url: asset("/og.png"), width: 1200, height: 630, alt: "مدن البحر" }],
    locale: "ar_SY",
    alternateLocale: "en_GB",
    siteName: "مدن البحر",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "مدن البحر | Mudun Al Baher",
    images: [asset("/og.png")],
  },
  icons: {
    icon: asset("/images/favicon.png"),
    apple: asset("/icons/apple-touch-icon.png"),
  },
  manifest: asset("/manifest.webmanifest"),
};

export const viewport: Viewport = {
  themeColor: "#0a0806",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The wordmark is the LCP element — first paint, and the preloader gates the
  // curtain on it. ReactDOM.preload emits exactly one hoisted <link>; a literal
  // <link> in <head> ends up in the prerendered HTML twice.
  ReactDOM.preload(variant("logo", "avif"), {
    as: "image",
    type: "image/avif",
    fetchPriority: "high",
  });

  return (
    <html lang="ar" dir="rtl" className={fontVars}>
      <body>
        {/* Hours, phone, address and the whole menu in the shape Google parses.
            Rendered from lib/content.ts, so the client editing his copy edits
            his structured data too. */}
        <script
          type="application/ld+json"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: JSON.stringify(restaurantJsonLd()) }}
        />
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
