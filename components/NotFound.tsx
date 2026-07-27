"use client";

import { asset } from "@/lib/asset";
import { NOT_FOUND, RESTAURANT } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import { skipPreloader } from "@/lib/stage";
import Picture from "./ui/Picture";

/* Set as this module is evaluated, which only happens on the 404 route.
   It cannot be an effect: the preloader is an earlier sibling in the tree, so
   its effect runs before any child's, and by then the curtain is already down. */
skipPreloader();

/**
 * The 404.
 *
 * Bilingual like everything else, and it offers a way back rather than an
 * apology — a dead end on a restaurant site is a lost booking.
 */
export default function NotFound() {
  const { t, lang } = useLang();

  return (
    <main className="grid min-h-[100svh] place-items-center px-6 py-24 text-center">
      <div>
        <div className="mx-auto w-[min(180px,44vw)] opacity-80">
          <Picture
            name="logo"
            alt={RESTAURANT.nameAr}
            sizes="180px"
            priority
            placeholder={false}
            className="h-auto w-full"
          />
        </div>

        <p className="micro mt-12 text-brass-600">404</p>
        <h1 className="display mt-4 text-[clamp(2.4rem,7vw,4.6rem)] leading-none text-cream">
          {NOT_FOUND.title[lang]}
        </h1>
        <p className="mx-auto mt-6 max-w-md text-muted">{NOT_FOUND.body[lang]}</p>

        <div className="mt-11 flex flex-wrap items-center justify-center gap-5">
          <a href={asset("/")} className="btn btn-solid micro px-8 py-3.5">
            {NOT_FOUND.home[lang]}
          </a>
          <a
            href={`tel:+${RESTAURANT.whatsapp}`}
            dir="ltr"
            className="micro tabular-nums text-muted transition-colors hover:text-brass-300"
          >
            {RESTAURANT.phones[0]}
          </a>
        </div>

        <p className="micro mt-14 text-faint">{t(RESTAURANT.address.ar, RESTAURANT.address.en)}</p>
      </div>
    </main>
  );
}
