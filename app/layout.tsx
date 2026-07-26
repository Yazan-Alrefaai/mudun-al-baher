import type { Metadata, Viewport } from "next";
import Providers from "@/components/Providers";
import { asset } from "@/lib/asset";
import "./globals.css";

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
  openGraph: {
    title: "مدن البحر | Mudun Al Baher",
    description: "Historic dining from the sea — fresh seafood in the heart of Damascus.",
    images: [asset("/images/interior-hall.jpg")],
    type: "website",
  },
  icons: { icon: asset("/images/favicon.png") },
};

export const viewport: Viewport = {
  themeColor: "#0a0806",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@400;700&family=IBM+Plex+Sans+Arabic:wght@200;300;400;500&family=Instrument+Serif:ital@0;1&family=Inter:wght@200;300;400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
