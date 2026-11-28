import { useEffect, useMemo, useState } from "react";
import * as employeesApi from "../../../../apis/employees-api";
import type { EmployeePerformance as PerformanceData, PerformanceBucket } from "../../../../apis/employees-api";
import { StatCard } from "../../../../shared/components/stat-card/stat-card";
import { BillsIcon, EmployeesIcon, ReviewsIcon, BillingIcon } from "../../../../shared/components/icons/icons";
import { initialsOf } from "../../../../shared/lib/initials";
import { istDayKey, istStartOfDay, istStartOfMonth } from "../../../../shared/lib/time-zone";
import { formatCurrency } from "../dashboard-page/dashboard-format";
import { RankedBars } from "../dashboard-page/ranked-bars";
import { ChangeChip, ColumnChart, type ColumnDatum } from "./performance-charts";

// Employees -> Performance: who brings in what, how busy each person is,
// what they do most, and when - compared with the previous period.

type RangeKey = "today" | "7d" | "30d" | "month" | "last-month" | "year" | "all";

const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "month", label: "This month" },
  { key: "last-month", label: "Last month" },
  { key: "year", label: "This year" },
  { key: "all", label: "All time" },
];

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SALON_HOURS = { open: 8, close: 22 };

function rangeToDates(range: RangeKey): { from?: Date; to?: Date } {
  const now = new Date();
  switch (range) {
    case "today":
      return { from: istStartOfDay(now), to: now };
    case "7d":
      return { from: new Date(istStartOfDay(now).getTime() - 6 * DAY_MS), to: now };
    case "30d":
      return { from: new Date(istStartOfDay(now).getTime() - 29 * DAY_MS), to: now };
    case "month":
      return { from: istStartOfMonth(now), to: now };
    case "last-month": {
      const thisMonth = istStartOfMonth(now);
      return { from: istStartOfMonth(new Date(thisMonth.getTime() - DAY_MS)), to: new Date(thisMonth.getTime() - 1) };
    }
    case "year":
      return { from: new Date(`${istDayKey(now).slice(0, 4)}-01-01T00:00:00+05:30`), to: now };
    default:
      return {};
  }
}

function hourLabel(hour: number): string {
  const suffix = hour < 12 ? "am" : "pm";
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h}${suffix}`;
}

// Every bucket between start and end (Indian time), so quiet days show as gaps.
function bucketKeys(
  bucket: PerformanceBucket,
  startIso: string,
  endIso: string,
): { key: string; label: string; axisLabel: string }[] {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  const keys: { key: string; label: string; axisLabel: string }[] = [];
  if (bucket === "hour") {
    const first = Math.floor((start + IST_OFFSET_MS) / 3_600_000) * 3_600_000 - IST_OFFSET_MS;
    for (let t = first; t <= end; t += 3_600_000) {
      const key = new Date(t + IST_OFFSET_MS).toISOString().slice(0, 13);
      const hour = Number(key.slice(11, 13));
      keys.push({ key, label: hourLabel(hour), axisLabel: hourLabel(hour) });
    }
  } else if (bucket === "day") {
    for (let t = istStartOfDay(new Date(start)).getTime(); t <= end; t += DAY_MS) {
      const key = istDayKey(new Date(t));
      const day = Number(key.slice(8, 10));
      keys.push({ key, label: `${day} ${MONTHS[Number(key.slice(5, 7)) - 1]}`, axisLabel: String(day) });
    }
  } else {
    let year = Number(istDayKey(new Date(start)).slice(0, 4));
    let month = Number(istDayKey(new Date(start)).slice(5, 7));
    const endKey = istDayKey(new Date(end)).slice(0, 7);
    for (let guard = 0; guard < 240; guard++) {
      const key = `${year}-${String(month).padStart(2, "0")}`;
      keys.push({ key, label: `${MONTHS[month - 1]} ${year}`, axisLabel: MONTHS[month - 1] });
      if (key >= endKey) break;
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
    }
  }
  return keys;
}

const pillClasses = (active: boolean) =>
  `shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
    active ? "bg-ink-900 text-white" : "bg-white text-ink-600 ring-1 ring-ink-200 hover:ring-ink-900"
  }`;

function Panel({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="border border-border bg-surface p-5 sm:p-6">
      <h3 className="font-semibold text-ink-900">{title}</h3>
      {subtitle ? <p className="mt-0.5 text-xs text-ink-500">{subtitle}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function EmployeePerformance() {
  const [range, setRange] = useState<RangeKey>("month");
  const [data, setData] = useState<PerformanceData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [metric, setMetric] = useState<"revenue" | "services">("revenue");

  useEffect(() => {
    let cancelled = false;
    const { from, to } = rangeToDates(range);
    employeesApi
      .getEmployeePerformance({ from: from?.toISOString(), to: to?.toISOString() })
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setHasError(false);
      })
      .catch(() => {
        if (!cancelled) setHasError(true);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [range]);

  function changeRange(next: RangeKey) {
    if (next === range) return;
    setIsLoading(true);
    setRange(next);
  }

  const view = useMemo(() => {
    if (!data) return null;
    const rows = data.employees;
    const working = rows.filter((row) => row.services > 0);
    const totalRevenue = rows.reduce((sum, row) => sum + row.revenue, 0);
    const totalServices = rows.reduce((sum, row) => sum + row.services, 0);
    const totalVisits = rows.reduce((sum, row) => sum + row.bills, 0);
    const prevRevenue = data.previousRange ? rows.reduce((sum, row) => sum + (row.prev_revenue ?? 0), 0) : null;
    const prevServices = data.previousRange ? rows.reduce((sum, row) => sum + (row.prev_services ?? 0), 0) : null;
    const activeStaff = rows.filter((row) => row.is_active).length;
    return { rows, working, totalRevenue, totalServices, totalVisits, prevRevenue, prevServices, activeStaff };
  }, [data]);

  const selected = useMemo(() => {
    if (!view) return null;
    return view.rows.find((row) => row.employee_id === selectedId) ?? view.working[0] ?? view.rows[0] ?? null;
  }, [view, selectedId]);

  const detail = useMemo(() => {
    if (!data || !view || !selected || !data.rangeStart) return null;
    const id = selected.employee_id;
    const staffCount = Math.max(1, view.working.length);
    const value = (row: { revenue: number; services: number }) => (metric === "revenue" ? row.revenue : row.services);

    let keys = bucketKeys(data.bucket, data.rangeStart, data.rangeEnd);
    const mine = new Map<string, number>();
    const team = new Map<string, number>();
    for (const point of data.trend) {
      team.set(point.key, (team.get(point.key) ?? 0) + value(point));
      if (point.employee_id === id) mine.set(point.key, (mine.get(point.key) ?? 0) + value(point));
    }
    if (data.bucket === "hour") {
      keys = keys.filter((k) => {
        const hour = Number(k.key.slice(11, 13));
        return (hour >= SALON_HOURS.open && hour <= SALON_HOURS.close) || team.has(k.key);
      });
    }
    const trend: ColumnDatum[] = keys.map((k) => ({
      key: k.key,
      label: k.label,
      axisLabel: k.axisLabel,
      value: mine.get(k.key) ?? 0,
      marker: (team.get(k.key) ?? 0) / staffCount,
    }));

    const weekdays: ColumnDatum[] = WEEKDAYS.map((label, index) => {
      const row = data.weekdays.find((w) => w.employee_id === id && w.dow === index + 1);
      return { key: label, label, value: row ? value(row) : 0 };
    });

    const hourRows = data.hours.filter((h) => h.employee_id === id);
    const firstHour = Math.min(SALON_HOURS.open, ...hourRows.map((h) => h.hour));
    const lastHour = Math.max(SALON_HOURS.close, ...hourRows.map((h) => h.hour));
    const hours: ColumnDatum[] = [];
    for (let hour = firstHour; hour <= lastHour; hour++) {
      const row = hourRows.find((h) => h.hour === hour);
      hours.push({ key: String(hour), label: hourLabel(hour), value: row ? value(row) : 0 });
    }

    const topServices = data.services
      .filter((s) => s.employee_id === id)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6)
      .map((s) => ({
        key: `${s.service}-${s.category ?? ""}`,
        label: s.service,
        value: metric === "revenue" ? s.revenue : s.count,
        detail: `${s.count} done${s.category ? ` · ${s.category}` : ""}`,
      }));

    const categoryTotals = new Map<string, number>();
    for (const s of data.services.filter((s) => s.employee_id === id)) {
      const category = s.category ?? "Other";
      categoryTotals.set(category, (categoryTotals.get(category) ?? 0) + (metric === "revenue" ? s.revenue : s.count));
    }
    const categories = [...categoryTotals.entries()].map(([label, total]) => ({ key: label, label, value: total }));

    const share = view.totalRevenue > 0 ? (selected.revenue / view.totalRevenue) * 100 : 0;
    const teamAvgRevenue = view.totalRevenue / staffCount;
    return { trend, weekdays, hours, topServices, categories, share, teamAvgRevenue };
  }, [data, view, selected, metric]);

  const format = metric === "revenue" ? formatCurrency : (n: number) => `${Math.round(n)}`;
  const rangeLabel = RANGE_OPTIONS.find((option) => option.key === range)?.label ?? "";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p className="max-w-3xl text-sm text-ink-500">
          Revenue is the value of services each person performed (before bill discounts and tax).
          {data?.previousRange ? " Changes compare with the previous period of the same length." : ""}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {RANGE_OPTIONS.map((option) => (
            <button key={option.key} type="button" onClick={() => changeRange(option.key)} className={pillClasses(range === option.key)}>
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {hasError ? (
        <p className="border border-dashed border-ink-200 p-6 text-center text-sm text-ink-500">
          Couldn't load performance right now. Please try again.
        </p>
      ) : !view || (isLoading && !data) ? (
        <p className="p-6 text-center text-sm text-ink-500">Loading…</p>
      ) : (
        <div className={`flex flex-col gap-6 transition-opacity ${isLoading ? "opacity-60" : ""}`}>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Service revenue"
              value={formatCurrency(view.totalRevenue)}
              caption={
                <span className="flex items-center gap-2">
                  <ChangeChip current={view.totalRevenue} previous={view.prevRevenue} /> {rangeLabel.toLowerCase()}
                </span>
              }
              icon={<BillingIcon />}
            />
            <StatCard
              label="Services done"
              value={view.totalServices}
              caption={
                <span className="flex items-center gap-2">
                  <ChangeChip current={view.totalServices} previous={view.prevServices} /> across {view.totalVisits} visits
                </span>
              }
              icon={<BillsIcon />}
            />
            <StatCard
              label="Avg. per service"
              value={formatCurrency(view.totalServices > 0 ? view.totalRevenue / view.totalServices : 0)}
              caption="Revenue ÷ services done"
              icon={<ReviewsIcon />}
            />
            <StatCard
              label="Staff who billed"
              value={`${view.working.length} / ${view.activeStaff}`}
              caption="Active staff with at least one service"
              icon={<EmployeesIcon />}
            />
          </div>

          {view.working.length === 0 ? (
            <p className="border border-dashed border-ink-200 p-8 text-center text-sm text-ink-500">
              No services billed in this period yet.
            </p>
          ) : (
            <>
              <section className="border border-border bg-surface">
                <div className="flex flex-wrap items-end justify-between gap-2 px-5 pt-5 sm:px-6">
                  <div>
                    <h3 className="font-semibold text-ink-900">Leaderboard</h3>
                    <p className="mt-0.5 text-xs text-ink-500">Select someone to see their breakdown below.</p>
                  </div>
                </div>

                {/* Desktop table */}
                <div className="mt-4 hidden overflow-x-auto md:block">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-y border-border bg-canvas text-left text-xs font-medium text-ink-500">
                        <th className="px-5 py-2.5 sm:px-6">Staff</th>
                        <th className="px-3 py-2.5 text-right">Revenue</th>
                        <th className="w-[18%] px-3 py-2.5">Share</th>
                        <th className="px-3 py-2.5 text-right">Services</th>
                        <th className="px-3 py-2.5 text-right">Visits</th>
                        <th className="px-3 py-2.5 text-right">Avg / visit</th>
                        <th className="px-5 py-2.5 text-right sm:px-6">Per working day</th>
                      </tr>
                    </thead>
                    <tbody>
                      {view.rows.map((row, index) => {
                        const share = view.totalRevenue > 0 ? (row.revenue / view.totalRevenue) * 100 : 0;
                        const isSelected = selected?.employee_id === row.employee_id;
                        return (
                          <tr
                            key={row.employee_id}
                            onClick={() => setSelectedId(row.employee_id)}
                            className={`cursor-pointer border-b border-border last:border-b-0 transition ${
                              isSelected ? "bg-canvas" : "hover:bg-canvas/60"
                            }`}
                          >
                            <td className="px-5 py-3 sm:px-6">
                              <div className="flex items-center gap-3">
                                <span className="w-5 text-xs font-semibold text-ink-400 tabular-nums">{index + 1}</span>
                                <span
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                                    isSelected ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-700"
                                  }`}
                                >
                                  {initialsOf(row.employee_name)}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-ink-900">{row.employee_name}</p>
                                  <p className="truncate text-xs text-ink-500">
                                    {row.designation ?? "Staff"}
                                    {!row.is_active ? " · inactive" : ""}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3 text-right">
                              <p className="font-semibold text-ink-900 tabular-nums">{formatCurrency(row.revenue)}</p>
                              <div className="mt-1 flex justify-end">
                                <ChangeChip current={row.revenue} previous={row.prev_revenue} />
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 flex-1 rounded-full bg-ink-100">
                                  <div className="h-full rounded-full bg-ink-900" style={{ width: `${share}%` }} />
                                </div>
                                <span className="w-9 text-right text-xs text-ink-500 tabular-nums">{Math.round(share)}%</span>
                              </div>
                            </td>
                            <td className="px-3 py-3 text-right text-ink-700 tabular-nums">{row.services}</td>
                            <td className="px-3 py-3 text-right text-ink-700 tabular-nums">{row.bills}</td>
                            <td className="px-3 py-3 text-right text-ink-700 tabular-nums">
                              {row.bills > 0 ? formatCurrency(row.revenue / row.bills) : "-"}
                            </td>
                            <td className="px-5 py-3 text-right text-ink-700 tabular-nums sm:px-6">
                              {row.active_days > 0 ? formatCurrency(row.revenue / row.active_days) : "-"}
                              <p className="text-xs text-ink-400">{row.active_days} day{row.active_days === 1 ? "" : "s"}</p>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile cards */}
                <ul className="mt-4 flex flex-col gap-2 px-4 pb-4 md:hidden">
                  {view.rows.map((row, index) => {
                    const share = view.totalRevenue > 0 ? (row.revenue / view.totalRevenue) * 100 : 0;
                    const isSelected = selected?.employee_id === row.employee_id;
                    return (
                      <li key={row.employee_id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(row.employee_id)}
                          className={`w-full rounded-2xl border p-4 text-left transition ${
                            isSelected ? "border-ink-900 bg-canvas" : "border-border bg-white"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-semibold text-ink-400">{index + 1}</span>
                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-100 text-xs font-semibold text-ink-700">
                              {initialsOf(row.employee_name)}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-medium text-ink-900">{row.employee_name}</span>
                              <span className="block text-xs text-ink-500">
                                {row.services} services · {row.bills} visits
                              </span>
                            </span>
                            <span className="text-right">
                              <span className="block font-semibold text-ink-900 tabular-nums">{formatCurrency(row.revenue)}</span>
                              <ChangeChip current={row.revenue} previous={row.prev_revenue} />
                            </span>
                          </div>
                          <div className="mt-3 h-1.5 rounded-full bg-ink-100">
                            <div className="h-full rounded-full bg-ink-900" style={{ width: `${share}%` }} />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {selected && detail ? (
                <div className="flex flex-col gap-6">
                  <div className="flex flex-col gap-4 border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <div className="flex items-center gap-4">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-900 text-sm font-semibold text-white">
                        {initialsOf(selected.employee_name)}
                      </span>
                      <div>
                        <p className="text-lg font-semibold text-ink-900">{selected.employee_name}</p>
                        <p className="text-sm text-ink-500">
                          {Math.round(detail.share)}% of service revenue ·{" "}
                          {selected.revenue >= detail.teamAvgRevenue ? "above" : "below"} team average (
                          {formatCurrency(detail.teamAvgRevenue)})
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-1 self-start rounded-full bg-canvas p-1 sm:self-auto">
                      {(["revenue", "services"] as const).map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setMetric(option)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                            metric === option ? "bg-ink-900 text-white" : "text-ink-600 hover:text-ink-900"
                          }`}
                        >
                          {option === "revenue" ? "Revenue" : "Services"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Panel
                    title={`${metric === "revenue" ? "Revenue" : "Services"} over time`}
                    subtitle={
                      data?.bucket === "hour" ? "By hour" : data?.bucket === "day" ? "By day" : "By month"
                    }
                  >
                    <ColumnChart data={detail.trend} formatValue={format} markerLabel="Team avg" height={180} />
                  </Panel>

                  <div className="grid gap-6 xl:grid-cols-2">
                    <Panel title="Top services" subtitle="What they do most">
                      {detail.topServices.length > 0 ? (
                        <RankedBars rows={detail.topServices} formatValue={format} />
                      ) : (
                        <p className="text-sm text-ink-400">No services in this period.</p>
                      )}
                    </Panel>
                    <Panel title="By category" subtitle="Where their work comes from">
                      {detail.categories.length > 0 ? (
                        <RankedBars rows={detail.categories} formatValue={format} />
                      ) : (
                        <p className="text-sm text-ink-400">No services in this period.</p>
                      )}
                    </Panel>
                    <Panel title="Busiest days" subtitle="Day of the week">
                      <ColumnChart data={detail.weekdays} formatValue={format} height={130} showEveryLabel />
                    </Panel>
                    <Panel title="Peak hours" subtitle="Time of day the service was billed">
                      <ColumnChart data={detail.hours} formatValue={format} height={130} />
                    </Panel>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      )}
    </div>
  );
}
