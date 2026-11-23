import { adminApiClient } from "./api-client";

export type ActivityLogLevel = "info" | "warning" | "error";
export type ActivityLogStatus = "success" | "failed";

export type ActivityLog = {
  id: string;
  user_id: string | null;
  user_name: string | null;
  action: string;
  description: string;
  level: ActivityLogLevel;
  status: ActivityLogStatus;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

export type PagedResult<T> = { items: T[]; total: number };

export type ListActivityLogsPagedInput = {
  page?: number;
  pageSize?: number;
  search?: string;
  level?: ActivityLogLevel;
  status?: ActivityLogStatus;
  dateFrom?: string;
  dateTo?: string;
};

export function listActivityLogsPaged(
  input: ListActivityLogsPagedInput,
): Promise<PagedResult<ActivityLog>> {
  return adminApiClient<PagedResult<ActivityLog>>("/api/activity-logs/list-paged", {
    method: "POST",
    body: input,
  });
}

export type ActivityLogStats = {
  total: number;
  today: number;
  failedToday: number;
  warningsToday: number;
};

export function getActivityLogStats(): Promise<ActivityLogStats> {
  return adminApiClient<ActivityLogStats>("/api/activity-logs/stats", { method: "POST" });
}
