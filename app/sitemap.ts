import type { MetadataRoute } from "next";
import { siteRoot } from "@/lib/seo";

/**
 * One page, two languages. `alternates.languages` is what tells Google the
 * Arabic and English readings are the same page rather than duplicates.
 */
// Metadata routes are dynamic by default; a static export needs them pinned.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const root = siteRoot();
  return [
    {
      url: root,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
      alternates: {
        languages: {
          ar: root,
          en: root,
        },
      },
    },
  ];
}
