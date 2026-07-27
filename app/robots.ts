import type { MetadataRoute } from "next";
import { asset } from "@/lib/asset";
import { SITE_URL } from "@/lib/seo";

// Metadata routes are dynamic by default; a static export needs them pinned.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}${asset("/sitemap.xml")}`,
  };
}
