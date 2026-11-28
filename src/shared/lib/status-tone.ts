// Maps each domain status onto the soft status tints defined in index.css:
// good (done/paid), info (scheduled/confirmed), warning (waiting), serious
// (partly there), critical (cancelled/failed), neutral (everything else).
export type StatusTone = "good" | "info" | "warning" | "serious" | "critical" | "neutral";

export function appointmentStatusTone(status: string): StatusTone {
  switch (status) {
    case "completed":
      return "good";
    case "confirmed":
      return "info";
    case "pending":
      return "warning";
    case "no_show":
      return "serious";
    case "cancelled":
      return "critical";
    default:
      return "neutral";
  }
}

export function paymentStatusTone(status: string): StatusTone {
  switch (status) {
    case "paid":
      return "good";
    case "partial":
      return "serious";
    case "pending":
      return "warning";
    default:
      return "neutral";
  }
}

export function logLevelTone(level: string): StatusTone {
  switch (level) {
    case "warning":
      return "warning";
    case "error":
      return "critical";
    default:
      return "info";
  }
}

export function logOutcomeTone(status: string): StatusTone {
  return status === "failed" ? "critical" : "good";
}
