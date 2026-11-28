import type * as employeesApi from "../../../../apis/employees-api";

export const EMPLOYEE_CONSENT_STATUS: Record<
  employeesApi.Employee["consent_status"],
  { label: string; tone: "good" | "warning" | "critical" | "neutral" }
> = {
  not_asked: { label: "Not sent", tone: "neutral" },
  pending: { label: "Awaiting reply", tone: "warning" },
  given: { label: "Accepted", tone: "good" },
  declined: { label: "Declined", tone: "critical" },
};
