import { RESTAURANT } from "./content";
import type { Lang } from "./i18n";

/* ============================================================
   بناء رسالة الحجز على واتساب
   Turning the booking form into a WhatsApp message.

   No backend: the whole flow is a link. The value for the owner is that every
   booking lands in his WhatsApp already formatted — date, time, party size —
   instead of "مرحبا" and a conversation to extract them.
   ============================================================ */

export type Booking = {
  /** ISO yyyy-mm-dd, as an <input type="date"> gives it */
  date: string;
  /** 24h HH:mm */
  time: string;
  party: number;
  name?: string;
  note?: string;
};

/** Largest party the picker offers before it becomes "more than 12". */
export const MAX_PARTY = 12;

/** Damascus, which is what the restaurant's clock says regardless of the visitor. */
const TZ = "Asia/Damascus";

/** yyyy-mm-dd for a date, in Damascus rather than the visitor's zone. */
export function damascusToday(now = new Date()): string {
  // en-CA formats as yyyy-mm-dd, which is what <input type="date"> wants
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Minutes past midnight, Damascus time. */
export function damascusMinutes(now = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  const [h, m] = parts.split(":").map(Number);
  return h * 60 + m;
}

/**
 * Every half hour the kitchen seats, as HH:mm.
 *
 * `closeHour` may run past 24 (26 = 2am), so the slots wrap into the next day's
 * clock. The last slot is one hour before closing — nobody is seated at the
 * moment the doors shut, and offering it makes the restaurant look careless.
 */
export function slots(): string[] {
  const out: string[] = [];
  const last = RESTAURANT.closeHour * 60 - 60;
  for (let m = RESTAURANT.openHour * 60; m <= last; m += 30) {
    const h = Math.floor(m / 60) % 24;
    out.push(`${String(h).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  }
  return out;
}

/**
 * The slots still bookable on a given day.
 *
 * For today that means everything at least 45 minutes out — a booking for
 * "in five minutes" is a phone call, not a form.
 */
export function slotsFor(date: string, now = new Date()): string[] {
  const all = slots();
  if (date !== damascusToday(now)) return all;

  const cutoff = damascusMinutes(now) + 45;
  return all.filter((s) => {
    const [h, m] = s.split(":").map(Number);
    // slots after midnight belong to the following clock day
    const minutes = h * 60 + m + (h < RESTAURANT.openHour ? 24 * 60 : 0);
    return minutes >= cutoff;
  });
}

/** "الأحد ٢٧ تموز" / "Sunday 27 July" — spelled out, so the owner cannot misread it. */
export function formatDate(date: string, lang: Lang): string {
  const [y, m, d] = date.split("-").map(Number);
  const at = new Date(Date.UTC(y, m - 1, d, 12));
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-SY" : "en-GB", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(at);
}

/** 21:30 → "٩:٣٠ مساءً" / "9:30 pm". */
export function formatTime(time: string, lang: Lang): string {
  const [h, m] = time.split(":").map(Number);
  const at = new Date(Date.UTC(2000, 0, 1, h, m));
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-SY" : "en-GB", {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(at);
}

/**
 * The message itself — always Arabic, whichever language the visitor is
 * reading. It is going to the owner's phone, not back to the visitor.
 */
export function bookingMessage(b: Booking): string {
  // Arabic-Indic digits throughout. Intl already renders the date and time that
  // way, and a Western "2" next to "٢٨ تموز" looks like a copy-paste accident.
  const digits = (n: number) => new Intl.NumberFormat("ar-SY").format(n);
  const lines = [
    `مرحباً، أود حجز طاولة في ${RESTAURANT.nameAr}.`,
    "",
    `التاريخ: ${formatDate(b.date, "ar")}`,
    `الوقت: ${formatTime(b.time, "ar")}`,
    `عدد الأشخاص: ${b.party > MAX_PARTY ? `أكثر من ${digits(MAX_PARTY)}` : digits(b.party)}`,
  ];
  if (b.name?.trim()) lines.push(`الاسم: ${b.name.trim()}`);
  if (b.note?.trim()) lines.push(`ملاحظة: ${b.note.trim()}`);
  return lines.join("\n");
}

export function bookingLink(b: Booking): string {
  return `https://wa.me/${RESTAURANT.whatsapp}?text=${encodeURIComponent(bookingMessage(b))}`;
}
