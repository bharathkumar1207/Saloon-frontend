// Consistent date+time formatting for the admin portal — timestamps should
// show both, not just the date, so staff can tell apart same-day records.
import { APP_TIME_ZONE } from "./time-zone";

export function formatDateTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: APP_TIME_ZONE,
  });
}
