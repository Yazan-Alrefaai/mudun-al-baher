import { asset } from "./asset";
import { MENU, RESTAURANT, WEEK } from "./content";
import { IMAGE_NAMES, image } from "./images";

/* ============================================================
   بيانات منظّمة لمحركات البحث
   Structured data. A restaurant that ranks is a restaurant Google can read:
   name, hours, phone, menu and address in a shape it parses, not prose.
   ============================================================ */

/**
 * Normalised through URL, which lowercases the host.
 *
 * The deploy workflow builds this from `github.repository_owner`, and that
 * keeps its capitals: "https://Yazan-Alrefaai.github.io". Next's own
 * metadataBase lowercases it, so the canonical tag and the sitemap disagreed on
 * the address of the same page — which is exactly the signal a canonical exists
 * to prevent splitting.
 */
export const SITE_URL = (() => {
  const raw = process.env.NEXT_PUBLIC_SITE_URL ?? "https://yazan-alrefaai.github.io";
  try {
    return new URL(raw).origin;
  } catch {
    return raw.replace(/\/$/, "");
  }
})();

/** Absolute URL for a public asset, base path included. */
export const absolute = (path: string) => `${SITE_URL}${asset(path)}`;

/** The site's own root, which under GitHub Pages is not the domain root. */
export const siteRoot = () => `${SITE_URL}${asset("/")}`;

/**
 * Wall clock for schema.org.
 *
 * Midnight closing is the awkward case: `closeHour` 24 formats as "00:00",
 * which alongside `opens: 12:00` reads as a zero-length window rather than a
 * twelve-hour one. "23:59" is what Google's own examples use for it.
 */
const clock = (hour: number) => {
  if (hour % 24 === 0 && hour > 0) return "23:59";
  return `${String(hour % 24).padStart(2, "0")}:00`;
};

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/**
 * One specification per distinct set of hours, listing the days that share it.
 *
 * Reading WEEK rather than the defaults means the day the owner tells us he
 * closes on Mondays, the search result stops claiming otherwise. Closed days
 * are simply absent, which is how schema.org expresses them.
 */
function openingHours() {
  const groups = new Map<string, number[]>();
  WEEK.forEach((day, index) => {
    if (!day) return;
    const key = `${day.open}-${day.close}`;
    groups.set(key, [...(groups.get(key) ?? []), index]);
  });

  return [...groups.entries()].map(([key, days]) => {
    const [open, close] = key.split("-").map(Number);
    return {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: days.map((d) => DAY_NAMES[d]),
      opens: clock(open),
      closes: clock(close),
    };
  });
}

/**
 * Restaurant JSON-LD.
 *
 * Deliberately missing `geo` and `priceRange`: the exact pin and the price band
 * are two of the things only the owner can supply, and a guessed latitude is
 * worse than none — it puts a competitor's doorway on the map card. See §6 of
 * the handoff for the full list of content the owner still owes.
 */
export function restaurantJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "@id": `${siteRoot()}#restaurant`,
    name: RESTAURANT.nameAr,
    alternateName: RESTAURANT.nameEn,
    url: siteRoot(),
    telephone: RESTAURANT.phones.map((p) => `+963${p.replace(/^0/, "")}`),
    servesCuisine: ["Seafood", "Syrian", "Levantine", "مأكولات بحرية"],
    acceptsReservations: `https://wa.me/${RESTAURANT.whatsapp}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: RESTAURANT.address.en,
      addressLocality: "Damascus",
      addressCountry: "SY",
    },
    sameAs: [RESTAURANT.instagram],
    image: IMAGE_NAMES.filter((n) => n !== "logo").map((n) => absolute(image(n).fallback)),
    openingHoursSpecification: openingHours(),
    hasMenu: {
      "@type": "Menu",
      name: RESTAURANT.nameAr,
      inLanguage: ["ar", "en"],
      hasMenuSection: MENU.map((category) => ({
        "@type": "MenuSection",
        name: category.name.ar,
        hasMenuItem: category.items.map((dish) => ({
          "@type": "MenuItem",
          name: dish.name.ar,
          ...(dish.desc ? { description: dish.desc.ar } : {}),
        })),
      })),
    },
  };
}
