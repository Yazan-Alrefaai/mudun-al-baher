import type { MetadataRoute } from "next";
import { asset } from "@/lib/asset";
import { DOC_TITLE, RESTAURANT } from "@/lib/content";

// Metadata routes are dynamic by default; a static export needs them pinned.
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: DOC_TITLE.ar,
    short_name: RESTAURANT.nameAr,
    description: RESTAURANT.address.ar,
    lang: "ar",
    dir: "rtl",
    // Under GitHub Pages the app is not at the domain root, and a manifest with
    // start_url "/" installs a shortcut to somebody else's page.
    start_url: asset("/"),
    scope: asset("/"),
    display: "standalone",
    background_color: "#0a0806",
    theme_color: "#0a0806",
    icons: [
      { src: asset("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
      { src: asset("/icons/icon-512.png"), sizes: "512x512", type: "image/png" },
      {
        src: asset("/icons/maskable-512.png"),
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
