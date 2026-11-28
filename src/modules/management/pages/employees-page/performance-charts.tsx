import { useState } from "react";

// Small single-hue column chart used across the Performance tab. Every
// column gets a hover/tap readout; an optional marker per column shows a
// comparison value (e.g. team average) as a thin line.
export type ColumnDatum = {
  key: string;
  label: string;
  // Short text under the column (defaults to label).
  axisLabel?: string;
  value: number;
  marker?: number;
};

export function ColumnChart({
  data,
  formatValue,
  height = 160,
  markerLabel,
  showEveryLabel,
}: {
  data: ColumnDatum[];
  formatValue: (value: number) => string;
  height?: number;
  markerLabel?: string;
  showEveryLabel?: boolean;
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => Math.max(d.value, d.marker ?? 0)));
  const labelEvery = showEveryLabel ? 1 : Math.max(1, Math.ceil(data.length / 8));
  const peakIndex = data.reduce((best, d, i) => (d.value > (data[best]?.value ?? -1) ? i : best), 0);
  const focus = active ?? (data[peakIndex]?.value > 0 ? peakIndex : null);

  return (
    <div>
      <div className="flex min-h-10 items-end justify-between gap-3">
        {focus !== null && data[focus] ? (
          <p className="text-sm text-ink-500">
            <span className="font-medium text-ink-900">{data[focus].label}</span>
            {" · "}
            <span className="font-semibold text-ink-900 tabular-nums">{formatValue(data[focus].value)}</span>
            {data[focus].marker !== undefined && markerLabel ? (
              <span className="ml-2 text-xs text-ink-400">
                {markerLabel} {formatValue(data[focus].marker ?? 0)}
              </span>
            ) : null}
            {active === null ? <span className="ml-2 text-xs text-ink-400">(best)</span> : null}
          </p>
        ) : (
          <p className="text-sm text-ink-400">No activity in this period.</p>
        )}
        {markerLabel ? (
          <span className="flex shrink-0 items-center gap-1.5 text-xs text-ink-400">
            <span className="h-0.5 w-4 rounded bg-ink-400" />
            {markerLabel}
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex items-end gap-[3px] sm:gap-1.5" style={{ height }} onMouseLeave={() => setActive(null)}>
        {data.map((d, i) => {
          const barHeight = (d.value / max) * 100;
          const markerBottom = d.marker !== undefined ? (d.marker / max) * 100 : null;
          return (
            <button
              key={d.key}
              type="button"
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
              aria-label={`${d.label}: ${formatValue(d.value)}`}
              className="relative flex h-full min-w-0 flex-1 items-end rounded-t-md outline-none"
            >
              <span
                className={`w-full rounded-t-md transition-colors ${
                  focus === i ? "bg-ink-900" : d.value > 0 ? "bg-ink-300" : "bg-ink-100"
                }`}
                style={{ height: d.value > 0 ? `${Math.max(barHeight, 2)}%` : "2px" }}
              />
              {markerBottom !== null && markerBottom > 0 ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 left-0 h-0.5 bg-ink-400"
                  style={{ bottom: `${markerBottom}%` }}
                />
              ) : null}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex gap-[3px] sm:gap-1.5">
        {data.map((d, i) => (
          <span key={d.key} className="min-w-0 flex-1 truncate text-center text-[0.65rem] text-ink-400">
            {i % labelEvery === 0 ? (d.axisLabel ?? d.label) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ChangeChip({ current, previous }: { current: number; previous: number | null }) {
  if (previous === null) return null;
  if (previous === 0) {
    return current > 0 ? (
      <span className="rounded-full bg-status-info-bg px-2 py-0.5 text-[0.7rem] font-medium text-status-info-fg">New</span>
    ) : null;
  }
  const change = ((current - previous) / previous) * 100;
  const rounded = Math.round(change);
  const tone =
    rounded > 0
      ? "bg-status-good-bg text-status-good-fg"
      : rounded < 0
        ? "bg-status-critical-bg text-status-critical-fg"
        : "bg-canvas text-ink-500";
  return (
    <span className={`rounded-full px-2 py-0.5 text-[0.7rem] font-medium tabular-nums ${tone}`}>
      {rounded > 0 ? "↑" : rounded < 0 ? "↓" : ""} {Math.abs(rounded)}%
    </span>
  );
}
