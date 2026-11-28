import { APP_TIME_ZONE, istDayKey, istStartOfDay, istStartOfMonth } from "../../../../shared/lib/time-zone";

export function formatCurrency(value: number): string {
  const sign = value < 0 ? "−" : "";
  return `${sign}₹${Math.abs(value).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

// Indian calendar day (not UTC) — a bill at 11pm IST belongs to that day.
export const dayKey = istDayKey;
export const startOfDay = istStartOfDay;
export const startOfMonth = istStartOfMonth;

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", timeZone: APP_TIME_ZONE });
}
