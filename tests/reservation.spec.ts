import { test, expect } from "@playwright/test";
import {
  bookingLink,
  bookingMessage,
  damascusToday,
  formatDate,
  formatTime,
  slots,
  slotsFor,
} from "../lib/reservation";

/**
 * Pure-function tests against a fixed clock — no browser needed.
 *
 * Damascus is UTC+3 and does not observe DST any more, so a visitor's own zone
 * must never leak into which sittings are offered. The bug this guards against
 * is a visitor in, say, Berlin at 23:00 being told the kitchen is closed while
 * it is 00:00 in Damascus, or the reverse.
 */
const at = (iso: string) => new Date(iso);

test.describe("reservation slots — Damascus clock", () => {
  test("the day starts at the opening hour and stops an hour before closing", () => {
    const all = slots();
    expect(all[0]).toBe("12:00");
    expect(all.at(-1)).toBe("23:00");
    // half-hourly from 12:00 to 23:00 inclusive
    expect(all).toHaveLength(23);
  });

  test("before opening, every sitting is still available", () => {
    // 06:00 Damascus
    const now = at("2026-07-28T03:00:00Z");
    expect(slotsFor(damascusToday(now), now)).toHaveLength(slots().length);
  });

  test("mid-service, only sittings at least 45 minutes out are offered", () => {
    // 19:10 Damascus
    const now = at("2026-07-28T16:10:00Z");
    const open = slotsFor(damascusToday(now), now);
    expect(open[0]).toBe("20:00");
    expect(open).not.toContain("19:30");
  });

  test("after the last sitting, today is empty but tomorrow is whole", () => {
    // 23:30 Damascus
    const now = at("2026-07-28T20:30:00Z");
    expect(slotsFor(damascusToday(now), now)).toHaveLength(0);
    expect(slotsFor("2026-07-29", now)).toHaveLength(slots().length);
  });

  test("the visitor's own timezone does not change the answer", () => {
    // The same instant, 19:10 in Damascus. A UTC-8 visitor sees 09:10 locally;
    // the sittings offered must still be Damascus evening ones.
    const now = at("2026-07-28T16:10:00Z");
    expect(damascusToday(now)).toBe("2026-07-28");
    expect(slotsFor("2026-07-28", now)[0]).toBe("20:00");
  });
});

test.describe("the message the owner receives", () => {
  const booking = { date: "2026-07-28", time: "21:30", party: 4 };

  test("is Arabic, spelled out, and carries every field", () => {
    const msg = bookingMessage({ ...booking, name: "يزن", note: "طاولة قرب النافذة" });
    expect(msg).toContain("مدن البحر");
    expect(msg).toContain("الثلاثاء");
    expect(msg).toContain("٩:٣٠");
    expect(msg).toContain("عدد الأشخاص: ٤");
    expect(msg).toContain("الاسم: يزن");
    expect(msg).toContain("ملاحظة: طاولة قرب النافذة");
  });

  test("omits the optional lines when they are blank", () => {
    const msg = bookingMessage({ ...booking, name: "  ", note: "" });
    expect(msg).not.toContain("الاسم");
    expect(msg).not.toContain("ملاحظة");
  });

  test("says 'more than 12' rather than a number the kitchen cannot seat", () => {
    expect(bookingMessage({ ...booking, party: 13 })).toContain("أكثر من ١٢");
  });

  test("builds a wa.me link with the message encoded", () => {
    const link = bookingLink(booking);
    expect(link.startsWith("https://wa.me/963993315546?text=")).toBe(true);
    expect(decodeURIComponent(link)).toContain("عدد الأشخاص: ٤");
  });

  test("formats dates and times per language", () => {
    expect(formatDate("2026-07-28", "en")).toContain("Tuesday");
    expect(formatTime("21:30", "en").toLowerCase()).toContain("9:30");
  });
});
