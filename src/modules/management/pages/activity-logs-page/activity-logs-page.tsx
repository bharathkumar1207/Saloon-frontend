import { useEffect, useState } from "react";
import * as activityLogsApi from "../../../../apis/activity-logs-api";
import { StatCard } from "../../../../shared/components/stat-card/stat-card";
import { StatusBadge } from "../../../../shared/components/status-badge/status-badge";
import { logLevelTone, logOutcomeTone } from "../../../../shared/lib/status-tone";
import { Pagination } from "../../../../shared/components/pagination/pagination";
import { LogsIcon } from "../../../../shared/components/icons/icons";
import { formatDateTime } from "../../../../shared/lib/format-date";
import { useDebouncedValue } from "../../../../shared/lib/use-debounced-value";

const PAGE_SIZE = 25;

const inputClasses =
  "mt-1 w-full border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

export function ActivityLogsPage() {
  const [logs, setLogs] = useState<activityLogsApi.ActivityLog[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<activityLogsApi.ActivityLogStats | null>(null);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [levelFilter, setLevelFilter] = useState<"all" | activityLogsApi.ActivityLogLevel>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | activityLogsApi.ActivityLogStatus>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const hasFilters =
    search.trim() !== "" || levelFilter !== "all" || statusFilter !== "all" || dateFrom !== "" || dateTo !== "";

  function clearFilters() {
    setSearch("");
    setLevelFilter("all");
    setStatusFilter("all");
    setDateFrom("");
    setDateTo("");
  }

  function refreshStats() {
    activityLogsApi.getActivityLogStats().then(setStats);
  }

  function refreshList() {
    setIsLoading(true);
    return activityLogsApi
      .listActivityLogsPaged({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined,
        level: levelFilter === "all" ? undefined : levelFilter,
        status: statusFilter === "all" ? undefined : statusFilter,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      })
      .then((result) => {
        setLogs(result.items);
        setTotal(result.total);
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    refreshStats();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, levelFilter, statusFilter, dateFrom, dateTo]);

  useEffect(() => {
    refreshList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, levelFilter, statusFilter, dateFrom, dateTo]);

  return (
    <div>
      <h1 className="text-2xl font-semibold text-foreground">Activity Logs</h1>
      <p className="mt-1 text-sm text-muted">
        Who did what, when - every notable action across the portal.
      </p>

      {stats ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <StatCard label="Total" value={stats.total} icon={<LogsIcon />} />
          <StatCard label="Today" value={stats.today} icon={<LogsIcon />} />
          <StatCard label="Failed Today" value={stats.failedToday} icon={<LogsIcon />} />
          <StatCard label="Warnings Today" value={stats.warningsToday} icon={<LogsIcon />} />
        </div>
      ) : null}

      <div className="mt-6 flex flex-col gap-3 border border-border bg-surface p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="text-sm font-medium text-foreground sm:min-w-[200px] sm:flex-1">
          Search
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Who, action, or description"
            className={inputClasses}
          />
        </label>
        <label className="text-sm font-medium text-foreground">
          Level
          <select
            value={levelFilter}
            onChange={(event) => setLevelFilter(event.target.value as typeof levelFilter)}
            className={inputClasses}
          >
            <option value="all">All</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="error">Error</option>
          </select>
        </label>
        <label className="text-sm font-medium text-foreground">
          Status
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
            className={inputClasses}
          >
            <option value="all">All</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
          </select>
        </label>
        <div className="flex gap-3">
          <label className="flex-1 text-sm font-medium text-foreground sm:flex-none">
            From
            <input
              type="date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
              className={inputClasses}
            />
          </label>
          <label className="flex-1 text-sm font-medium text-foreground sm:flex-none">
            To
            <input
              type="date"
              value={dateTo}
              onChange={(event) => setDateTo(event.target.value)}
              className={inputClasses}
            />
          </label>
        </div>
        {hasFilters ? (
          <button
            type="button"
            onClick={clearFilters}
            className="self-start px-3 py-2 text-sm font-medium text-muted hover:text-foreground sm:self-auto"
          >
            Clear
          </button>
        ) : null}
      </div>

      {!isLoading && hasFilters ? (
        <p className="mt-3 text-sm text-muted">Showing {total} matching log entries.</p>
      ) : null}

      <div className="mt-3 overflow-x-auto border border-border bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-4 py-3 font-medium">Time</th>
              <th className="px-4 py-3 font-medium">Who</th>
              <th className="px-4 py-3 font-medium">Activity</th>
              <th className="px-4 py-3 font-medium">Level</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td className="px-4 py-4 text-muted" colSpan={5}>
                  Loading…
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-muted" colSpan={5}>
                  {hasFilters ? "No log entries match these filters." : "No activity logged yet."}
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDateTime(log.created_at)}</td>
                  <td className="px-4 py-3 text-foreground">{log.user_name ?? "-"}</td>
                  <td className="px-4 py-3 text-foreground">{log.description}</td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={logLevelTone(log.level)}>{log.level}</StatusBadge>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={logOutcomeTone(log.status)}>{log.status}</StatusBadge>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
    </div>
  );
}
