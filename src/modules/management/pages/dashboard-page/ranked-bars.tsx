export type RankedBarRow = {
  key: string;
  label: string;
  value: number;
  detail?: string;
};

// Ranked horizontal bars in one hue, largest first, every value printed — so
// the parts compare on a shared baseline and nothing hides behind a hover.
export function RankedBars({
  rows,
  formatValue,
}: {
  rows: RankedBarRow[];
  formatValue: (value: number) => string;
}) {
  const sorted = [...rows].sort((a, b) => b.value - a.value);
  const max = Math.max(0, ...sorted.map((row) => row.value));
  const total = sorted.reduce((sum, row) => sum + row.value, 0);

  return (
    <ul className="flex flex-col gap-4">
      {sorted.map((row) => {
        const share = total > 0 ? Math.round((row.value / total) * 100) : 0;
        return (
          <li key={row.key}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium text-ink-900">{row.label}</span>
              <span className="shrink-0 font-semibold text-ink-900 tabular-nums">{formatValue(row.value)}</span>
            </div>
            <div className="mt-1.5 flex items-center gap-3">
              <div className="h-2.5 min-w-0 flex-1">
                {row.value > 0 ? (
                  <div
                    className="h-full rounded-r-[4px] bg-ink-900"
                    style={{ width: `${Math.max((row.value / max) * 100, 1.5)}%` }}
                  />
                ) : null}
              </div>
              <span className="w-9 shrink-0 text-right text-xs text-ink-500 tabular-nums">{share}%</span>
            </div>
            {row.detail ? <p className="mt-1 text-xs text-ink-500">{row.detail}</p> : null}
          </li>
        );
      })}
    </ul>
  );
}
