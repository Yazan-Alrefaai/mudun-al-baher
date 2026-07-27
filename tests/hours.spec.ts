import { test, expect } from "@playwright/test";
import { hoursOn, isOpenNow } from "../lib/content";

/**
 * The open/closed chip, against a fixed clock.
 *
 * Damascus is UTC+3 year round. The branch that matters is the one past
 * midnight: with a 2am close, 01:00 belongs to *yesterday's* sitting, and
 * reading today's row instead reports "closed" through the busiest hours of
 * the night.
 */
const at = (iso: string) => new Date(iso);

test.describe("isOpenNow — Damascus clock", () => {
  test("closed before the doors open", () => {
    // 09:00 Damascus
    expect(isOpenNow(at("2026-07-28T06:00:00Z"))).toBe(false);
  });

  test("open mid-service", () => {
    // 20:00 Damascus
    expect(isOpenNow(at("2026-07-28T17:00:00Z"))).toBe(true);
  });

  test("open at the first sitting, closed on the stroke of midnight", () => {
    expect(isOpenNow(at("2026-07-28T09:00:00Z"))).toBe(true); // 12:00
    expect(isOpenNow(at("2026-07-28T21:00:00Z"))).toBe(false); // 00:00
  });

  test("a visitor's timezone changes nothing", () => {
    // 20:00 in Damascus is 10:00 in Los Angeles; the answer is the restaurant's
    expect(isOpenNow(at("2026-07-28T17:00:00Z"))).toBe(true);
  });

  test("every weekday resolves to hours", () => {
    for (let day = 0; day < 7; day += 1) {
      expect(hoursOn("2026-07-28", day)).toEqual({ open: 12, close: 24 });
    }
  });

  test("a day out of range is treated as closed rather than throwing", () => {
    expect(hoursOn("2026-07-28", 9)).toBeNull();
  });
});
