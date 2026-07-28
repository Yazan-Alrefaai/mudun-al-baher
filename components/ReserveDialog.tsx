"use client";

import * as m from "motion/react-m";
import { AnimatePresence } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { A11Y, RESERVE, RESTAURANT } from "@/lib/content";
import { useFocusTrap } from "@/lib/focus";
import { useLang } from "@/lib/i18n";
import { lenisStart, lenisStop } from "@/lib/lenis";
import {
  MAX_PARTY,
  bookingLink,
  bookingMessage,
  damascusToday,
  slotsFor,
  formatTime,
} from "@/lib/reservation";
import { closeReserve, useReserveOpen } from "@/lib/reserve";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * The booking composer.
 *
 * Every call to action used to open an empty WhatsApp chat, which puts the work
 * of asking "when, and how many?" back on the restaurant. Three fields turn it
 * into a formatted message that arrives ready to answer — no backend, so it
 * still runs on static hosting.
 */
export default function ReserveDialog() {
  const open = useReserveOpen();
  const { t, lang } = useLang();
  const panel = useRef<HTMLDivElement>(null);
  useFocusTrap(panel, open, closeReserve);

  const today = useMemo(() => damascusToday(), []);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");
  const [party, setParty] = useState(2);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");

  const available = useMemo(() => slotsFor(date), [date]);

  // Keep the chosen time valid: changing the date can retire it, and the first
  // sitting of the next day is a better default than an empty select.
  useEffect(() => {
    if (!available.length) {
      setTime("");
      return;
    }
    setTime((current) => (available.includes(current) ? current : available[0]));
  }, [available]);

  // The page behind a modal must not scroll, and lenis owns the scroll here.
  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = "hidden";
    lenisStop();
    return () => {
      document.documentElement.style.overflow = "";
      lenisStart();
    };
  }, [open]);

  const booking = { date, time, party, name, note };
  const message = time ? bookingMessage(booking) : "";

  const field =
    "w-full rounded-xl border border-line bg-surface-2/70 px-4 py-3 text-cream outline-none transition-colors focus-visible:border-brass-500";

  return (
    <AnimatePresence>
      {open && (
        <m.div
          className="fixed inset-0 z-[130] grid place-items-center overflow-y-auto bg-ink/96 p-5 backdrop-blur-lg"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          onClick={closeReserve}
        >
          <m.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reserve-title"
            /* The panel scrolls, not the page behind it. On a short laptop
               window the form is taller than the viewport, and centring it in
               the overlay put the submit button below the fold with no way to
               reach it — the page's own scroll is locked while a modal is up. */
            className="relative max-h-[calc(100dvh-2.5rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface-1 p-7 shadow-[0_30px_90px_rgba(0,0,0,0.6)] md:p-9"
            initial={{ opacity: 0, y: 26, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.99 }}
            transition={{ duration: 0.5, ease: EASE }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeReserve}
              aria-label={A11Y.closeReserve[lang]}
              className="micro absolute end-5 top-5 text-muted transition-colors hover:text-brass-300"
            >
              {t("إغلاق", "Close")}
            </button>

            <h2 id="reserve-title" className="display-sm text-3xl leading-none text-cream">
              {RESERVE.title[lang]}
            </h2>
            <p className="mt-3 text-sm text-muted">{RESERVE.lede[lang]}</p>

            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="micro mb-2 block text-faint">{RESERVE.date[lang]}</span>
                <input
                  type="date"
                  value={date}
                  min={today}
                  onChange={(e) => setDate(e.target.value)}
                  className={field}
                />
              </label>

              <label className="block">
                <span className="micro mb-2 block text-faint">{RESERVE.time[lang]}</span>
                <select
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  disabled={!available.length}
                  className={field}
                >
                  {available.map((s) => (
                    <option key={s} value={s}>
                      {formatTime(s, lang)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block sm:col-span-2">
                <span className="micro mb-2 block text-faint">{RESERVE.party[lang]}</span>
                <select
                  value={party}
                  onChange={(e) => setParty(Number(e.target.value))}
                  className={field}
                >
                  {Array.from({ length: MAX_PARTY }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? RESERVE.guest[lang] : RESERVE.guests[lang]}
                    </option>
                  ))}
                  <option value={MAX_PARTY + 1}>{RESERVE.guestsPlus[lang]}</option>
                </select>
              </label>

              <label className="block">
                <span className="micro mb-2 block text-faint">{RESERVE.name[lang]}</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  className={field}
                />
              </label>

              <label className="block">
                <span className="micro mb-2 block text-faint">{RESERVE.note[lang]}</span>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={RESERVE.notePlaceholder[lang]}
                  className={`${field} placeholder:text-faint/70`}
                />
              </label>
            </div>

            {available.length === 0 && (
              <p className="mt-5 text-sm text-brass-300">{RESERVE.closedToday[lang]}</p>
            )}

            {/* Showing the message before it is sent is the point: the visitor
                knows exactly what lands on the restaurant's phone. */}
            {message && (
              <div className="mt-6 rounded-xl border border-line bg-surface-2/50 p-4">
                <span className="micro mb-2 block text-faint">{RESERVE.preview[lang]}</span>
                <p dir="rtl" lang="ar" className="whitespace-pre-line text-sm text-muted">
                  {message}
                </p>
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <a
                href={time ? bookingLink(booking) : undefined}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={!time}
                onClick={(e) => {
                  if (!time) {
                    e.preventDefault();
                    return;
                  }
                  track("reserve_send", { party, time });
                }}
                className={`btn btn-solid micro px-7 py-3.5 ${time ? "" : "pointer-events-none opacity-40"}`}
              >
                {RESERVE.submit[lang]}
              </a>
              <span className="micro text-faint">
                {RESERVE.or[lang]}{" "}
                <a
                  href={`tel:+${RESTAURANT.whatsapp}`}
                  dir="ltr"
                  className="tabular-nums text-brass-300 underline-offset-4 hover:underline"
                >
                  {RESTAURANT.phones[0]}
                </a>
              </span>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
