// The salon runs on Indian time. Everything the app shows or groups by day
// uses this zone, whatever time zone the viewer's device is set to.
// India has no daylight saving, so the offset is a fixed +05:30.
export const APP_TIME_ZONE = "Asia/Kolkata";
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function istShifted(date: Date): Date {
  return new Date(date.getTime() + IST_OFFSET_MS);
}

// "YYYY-MM-DD" of the Indian calendar day the instant falls on.
export function istDayKey(date: Date): string {
  return istShifted(date).toISOString().slice(0, 10);
}

// "YYYY-MM-DDTHH:mm" in Indian time - the format of <input type="datetime-local">.
export function toIstInputValue(value: string | Date): string {
  return istShifted(typeof value === "string" ? new Date(value) : value).toISOString().slice(0, 16);
}

// Reads a datetime-local value ("YYYY-MM-DDTHH:mm") as Indian time.
export function parseIstInput(value: string): Date {
  return new Date(`${value.length === 16 ? `${value}:00` : value}+05:30`);
}

export function istHour(date: Date): number {
  return istShifted(date).getUTCHours();
}

// Midnight (IST) starting the Indian day the instant falls on.
export function istStartOfDay(date: Date): Date {
  return new Date(`${istDayKey(date)}T00:00:00+05:30`);
}

export function istStartOfMonth(date: Date): Date {
  return new Date(`${istDayKey(date).slice(0, 8)}01T00:00:00+05:30`);
}
