import type { ReactNode } from "react";
import type { StatusTone } from "../../lib/status-tone";

const toneClasses: Record<StatusTone, string> = {
  good: "bg-status-good-bg text-status-good-fg",
  info: "bg-status-info-bg text-status-info-fg",
  warning: "bg-status-warning-bg text-status-warning-fg",
  serious: "bg-status-serious-bg text-status-serious-fg",
  critical: "bg-status-critical-bg text-status-critical-fg",
  neutral: "bg-status-neutral-bg text-status-neutral-fg",
};

// A soft tinted tag — the label carries the meaning, the muted tint just
// helps the eye group like states.
export function StatusBadge({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap capitalize ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}
