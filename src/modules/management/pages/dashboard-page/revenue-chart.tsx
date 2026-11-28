import { APP_TIME_ZONE } from "../../../../shared/lib/time-zone";
import { dayKey } from "./dashboard-format";
import { useRef, useState } from "react";
import { useElementWidth } from "../../../../shared/lib/use-element-width";
import { formatCurrency } from "./dashboard-format";

export type DailyRevenue = {
  key: string;
  date: Date;
  total: number;
  count: number;
};

const PLOT_HEIGHT = 220;
const TOP_PAD = 24;
const X_AXIS_BAND = 30;
const Y_AXIS_WIDTH = 52;
const MAX_BAR_WIDTH = 24;
const CORNER = 4;

// Round the axis to clean steps (1 / 2 / 2.5 / 5 × 10ⁿ) with about four ticks.
function niceScale(max: number): { top: number; step: number } {
  if (max <= 0) return { top: 1000, step: 250 };
  const rough = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((candidate) => candidate >= rough) ?? rough;
  return { top: Math.ceil(max / step) * step, step };
}

// One tick style per axis: full figures below ₹10,000, then K, then lakh.
function axisFormatter(top: number): (value: number) => string {
  const trim = (n: number) => String(Number(n.toFixed(1)));
  if (top >= 100000) return (value) => (value === 0 ? "₹0" : `₹${trim(value / 100000)}L`);
  if (top >= 10000) return (value) => (value === 0 ? "₹0" : `₹${trim(value / 1000)}K`);
  return (value) => `₹${value.toLocaleString("en-IN")}`;
}

// Square at the baseline, 4px rounded at the data end.
function columnPath(x: number, y: number, width: number, height: number): string {
  const r = Math.min(CORNER, height, width / 2);
  const bottom = y + height;
  return `M${x},${bottom} V${y + r} Q${x},${y} ${x + r},${y} H${x + width - r} Q${x + width},${y} ${x + width},${y + r} V${bottom} Z`;
}

function longDate(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", timeZone: APP_TIME_ZONE });
}

export function RevenueChart({ days }: { days: DailyRevenue[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(containerRef);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const max = Math.max(0, ...days.map((day) => day.total));
  const { top, step } = niceScale(max);
  const formatTick = axisFormatter(top);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);

  const plotWidth = Math.max(0, width - Y_AXIS_WIDTH);
  const band = days.length > 0 ? plotWidth / days.length : 0;
  const barWidth = Math.min(MAX_BAR_WIDTH, band * 0.6);
  const yFor = (value: number) => TOP_PAD + PLOT_HEIGHT - (value / top) * PLOT_HEIGHT;
  const showEveryLabel = band >= 28;
  const maxIndex = max > 0 ? days.findIndex((day) => day.total === max) : -1;

  const active = activeIndex !== null ? days[activeIndex] : null;
  const activeCenter = activeIndex !== null ? Y_AXIS_WIDTH + band * activeIndex + band / 2 : 0;
  const tooltipLeft = Math.min(Math.max(activeCenter, 70), Math.max(70, width - 70));

  return (
    <div>
      <div ref={containerRef} className="relative">
        {width > 0 ? (
          <svg
            width={width}
            height={TOP_PAD + PLOT_HEIGHT + X_AXIS_BAND}
            role="img"
            aria-label={`Daily revenue for the last ${days.length} days. Highest: ${formatCurrency(max)}.`}
            className="block overflow-visible"
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={Y_AXIS_WIDTH}
                  x2={width}
                  y1={yFor(tick)}
                  y2={yFor(tick)}
                  stroke={tick === 0 ? "var(--color-ink-200)" : "var(--color-ink-100)"}
                  strokeWidth={1}
                  shapeRendering="crispEdges"
                />
                <text
                  x={Y_AXIS_WIDTH - 10}
                  y={yFor(tick)}
                  textAnchor="end"
                  dominantBaseline="middle"
                  className="fill-ink-400 text-[11px] tabular-nums"
                >
                  {formatTick(tick)}
                </text>
              </g>
            ))}

            {days.map((day, index) => {
              const x = Y_AXIS_WIDTH + band * index + (band - barWidth) / 2;
              const barHeight = (day.total / top) * PLOT_HEIGHT;
              const isActive = activeIndex === index;
              const isLast = index === days.length - 1;
              const showLabel = showEveryLabel || isLast || (days.length - 1 - index) % 2 === 0;
              return (
                <g key={day.key}>
                  {barHeight > 0 ? (
                    <path
                      d={columnPath(x, yFor(day.total), barWidth, barHeight)}
                      className={`transition-colors ${isActive ? "fill-ink-500" : "fill-ink-900"}`}
                    />
                  ) : null}
                  {index === maxIndex && !isActive ? (
                    <text
                      x={x + barWidth / 2}
                      y={yFor(day.total) - 8}
                      textAnchor="middle"
                      className="fill-ink-700 text-[11px] font-semibold"
                    >
                      {formatTick(day.total)}
                    </text>
                  ) : null}
                  {showLabel ? (
                    <text
                      x={Y_AXIS_WIDTH + band * index + band / 2}
                      y={TOP_PAD + PLOT_HEIGHT + 20}
                      textAnchor="middle"
                      className={`text-[11px] tabular-nums ${isLast ? "fill-ink-900 font-semibold" : "fill-ink-400"}`}
                    >
                      {Number(dayKey(day.date).slice(8))}
                    </text>
                  ) : null}
                  <rect
                    x={Y_AXIS_WIDTH + band * index}
                    y={TOP_PAD}
                    width={band}
                    height={PLOT_HEIGHT}
                    fill="transparent"
                    tabIndex={0}
                    role="img"
                    aria-label={`${longDate(day.date)}: ${formatCurrency(day.total)} from ${day.count} bill${day.count === 1 ? "" : "s"}`}
                    onPointerEnter={() => setActiveIndex(index)}
                    onPointerLeave={() => setActiveIndex(null)}
                    onFocus={() => setActiveIndex(index)}
                    onBlur={() => setActiveIndex(null)}
                    className="cursor-default outline-none"
                  />
                </g>
              );
            })}
          </svg>
        ) : (
          <div style={{ height: TOP_PAD + PLOT_HEIGHT + X_AXIS_BAND }} />
        )}

        {active ? (
          <div
            role="presentation"
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-ink-900 px-3 py-2 text-center whitespace-nowrap text-white shadow-lg"
            style={{ left: tooltipLeft, top: Math.max(yFor(active.total) - 10, 40) }}
          >
            <p className="text-sm font-semibold">{formatCurrency(active.total)}</p>
            <p className="text-[11px] text-silver-300">
              {longDate(active.date)} · {active.count} bill{active.count === 1 ? "" : "s"}
            </p>
          </div>
        ) : null}
      </div>

      <details className="group mt-3 text-sm">
        <summary className="cursor-pointer list-none text-xs font-medium text-ink-500 transition hover:text-ink-900">
          <span className="group-open:hidden">View as table</span>
          <span className="hidden group-open:inline">Hide table</span>
        </summary>
        <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border border-ink-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left">
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2 text-right">Bills</th>
                <th className="px-3 py-2 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((day) => (
                <tr key={day.key} className="border-t border-ink-100">
                  <td className="px-3 py-2 text-ink-700">{longDate(day.date)}</td>
                  <td className="px-3 py-2 text-right text-ink-500 tabular-nums">{day.count}</td>
                  <td className="px-3 py-2 text-right font-medium text-ink-900 tabular-nums">
                    {formatCurrency(day.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
