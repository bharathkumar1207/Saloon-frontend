import { useEffect, useMemo, useState } from "react";
import * as billsApi from "../../../../apis/bills-api";

type RangeKey = "today" | "week" | "month" | "all";

const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "week", label: "Last 7 Days" },
  { key: "month", label: "This Month" },
  { key: "all", label: "All Time" },
];

function rangeToDates(range: RangeKey): { from?: Date; to?: Date } {
  const now = new Date();
  if (range === "today") {
    const from = new Date(now);
    from.setHours(0, 0, 0, 0);
    return { from, to: now };
  }
  if (range === "week") {
    const from = new Date(now);
    from.setDate(from.getDate() - 7);
    return { from, to: now };
  }
  if (range === "month") {
    const from = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from, to: now };
  }
  return {};
}

export function EmployeePerformance() {
  const [range, setRange] = useState<RangeKey>("month");
  const [revenue, setRevenue] = useState<billsApi.EmployeeRevenue[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    const { from, to } = rangeToDates(range);
    billsApi
      .getRevenueByEmployee({ from: from?.toISOString(), to: to?.toISOString() })
      .then(setRevenue)
      .finally(() => setIsLoading(false));
  }, [range]);

  const ranked = useMemo(
    () =>
      [...revenue]
        .filter((row) => Number(row.services_count) > 0)
        .sort((a, b) => Number(b.total_revenue) - Number(a.total_revenue)),
    [revenue],
  );

  const totalRevenue = ranked.reduce((sum, row) => sum + Number(row.total_revenue), 0);
  const totalServices = ranked.reduce((sum, row) => sum + Number(row.services_count), 0);
  const topPerformer = ranked[0];
  const maxRevenue = ranked.length > 0 ? Number(ranked[0].total_revenue) : 0;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Who's generating the most revenue and busiest.</p>
        <div className="flex gap-1">
          {RANGE_OPTIONS.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setRange(option.key)}
              className={`border px-3 py-1.5 text-xs font-medium transition ${
                range === option.key
                  ? "border-foreground bg-foreground text-surface"
                  : "border-border bg-surface text-muted hover:bg-background"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <p className="mt-6 text-muted">Loading…</p>
      ) : ranked.length === 0 ? (
        <p className="mt-6 text-muted">No billed services in this period yet.</p>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="border border-border bg-surface p-4">
              <p className="text-xs font-medium text-muted uppercase">Total Revenue</p>
              <p className="mt-1 text-2xl font-semibold text-foreground">
                ₹{totalRevenue.toFixed(2)}
              </p>
            </div>
            <div className="border border-border bg-surface p-4">
              <p className="text-xs font-medium text-muted uppercase">Services Billed</p>
              <p className="mt-1 text-2xl font-semibold text-foreground">{totalServices}</p>
            </div>
            <div className="border border-border bg-surface p-4">
              <p className="text-xs font-medium text-muted uppercase">Top Performer</p>
              <p className="mt-1 text-2xl font-semibold text-foreground">
                {topPerformer?.employee_name ?? "—"}
              </p>
              {topPerformer ? (
                <p className="mt-0.5 text-sm text-muted">
                  ₹{Number(topPerformer.total_revenue).toFixed(2)}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-6 border border-border bg-surface p-5">
            <h2 className="font-semibold text-foreground">Revenue by Employee</h2>
            <div className="mt-4 flex flex-col gap-4">
              {ranked.map((row, index) => {
                const revenueValue = Number(row.total_revenue);
                const widthPercent = maxRevenue > 0 ? (revenueValue / maxRevenue) * 100 : 0;
                return (
                  <div key={row.employee_id}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-medium text-foreground">
                        #{index + 1} {row.employee_name}
                      </span>
                      <span className="text-muted">
                        ₹{revenueValue.toFixed(2)} · {row.services_count} services
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full bg-background">
                      <div
                        className="h-2 bg-foreground"
                        style={{ width: `${Math.max(widthPercent, 2)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
