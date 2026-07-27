"use client";

/**
 * تحليلات خفيفة / privacy-light analytics.
 *
 * Off unless NEXT_PUBLIC_PLAUSIBLE_DOMAIN is set, so nothing is sent anywhere
 * until the owner asks for it. Plausible is cookieless and stores no personal
 * data, which means no consent banner — a banner on a restaurant's home page
 * costs more bookings than the numbers are worth.
 *
 * The point of the events is a sentence you can say to the owner after a week:
 * "four hundred people opened the booking form, ninety sent the message."
 */
declare global {
  interface Window {
    plausible?: (event: string, options?: { props?: Record<string, string | number> }) => void;
  }
}

export const ANALYTICS_DOMAIN = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ?? "";

export type TrackedEvent =
  | "reserve_open"
  | "reserve_send"
  | "call_click"
  | "whatsapp_click"
  | "maps_click"
  | "lang_switch";

export function track(event: TrackedEvent, props?: Record<string, string | number>) {
  if (typeof window === "undefined") return;
  window.plausible?.(event, props ? { props } : undefined);
}
