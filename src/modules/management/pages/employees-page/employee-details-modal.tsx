import { useEffect, useState } from "react";
import * as employeesApi from "../../../../apis/employees-api";
import { Modal } from "../../../../shared/components/modal/modal";
import { Button } from "../../../../shared/components/button/button";
import { StatusBadge } from "../../../../shared/components/status-badge/status-badge";
import { formatDateTime } from "../../../../shared/lib/format-date";
import { APP_TIME_ZONE } from "../../../../shared/lib/time-zone";
import { EMPLOYEE_CONSENT_STATUS } from "./employee-consent-status";

const LANGUAGE_NAMES: Record<string, string> = { en: "English", te: "Telugu", hi: "Hindi" };


function formatDate(value: string | null): string {
  return value ? new Date(value).toLocaleDateString(undefined, { timeZone: APP_TIME_ZONE }) : "-";
}

// Manager "View" on an employee: every HR detail, unmasked. Opening it asks
// the server for the real values, which records who looked.
export function EmployeeDetailsModal({
  employee,
  onClose,
}: {
  employee: employeesApi.Employee | null;
  onClose: () => void;
}) {
  const [details, setDetails] = useState<employeesApi.EmployeePrivateDetails | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!employee) return;
    let cancelled = false;
    employeesApi
      .revealEmployeeDetails(employee.id)
      .then((result) => {
        if (!cancelled) setDetails(result);
      })
      .catch(() => {
        if (!cancelled) setHasError(true);
      });
    return () => {
      cancelled = true;
      setDetails(null);
      setHasError(false);
    };
  }, [employee]);

  const status = employee ? EMPLOYEE_CONSENT_STATUS[employee.consent_status] ?? EMPLOYEE_CONSENT_STATUS.not_asked : null;
  const rows: [string, string][] = employee
    ? [
        ["Mobile", details?.mobile ?? "…"],
        ["Email", details ? (details.email ?? "-") : "…"],
        ["Aadhaar", details ? (details.aadhar_number ?? "-") : "…"],
        ["Bank account", details ? (details.bank_account_number ?? "-") : "…"],
        ["Bank IFSC", employee.bank_ifsc ?? "-"],
        ["Address", employee.address ?? "-"],
        ["Date of birth", formatDate(employee.date_of_birth)],
        ["Gender", employee.gender ?? "-"],
        ["Emergency contact", employee.emergency_contact_name ?? "-"],
        ["Emergency phone", details ? (details.emergency_contact_phone ?? "-") : "…"],
        ["Designation", employee.designation ?? "-"],
        ["Joined", formatDate(employee.joined_date)],
        ["Salary", employee.salary ? `₹${Number(employee.salary).toFixed(2)}` : "-"],
      ]
    : [];

  return (
    <Modal isOpen={employee !== null} onClose={onClose} maxWidthClassName="max-w-xl">
      {employee && status ? (
        <>
          <h2 className="font-semibold text-ink-900">{employee.name}</h2>
          <p className="mt-0.5 text-xs text-ink-500">Viewing these details is recorded in the activity log.</p>

          {hasError ? (
            <p className="mt-4 text-sm text-status-critical-fg">Couldn't load the details. Please try again.</p>
          ) : null}

          <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {rows.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-ink-500">{label}</dt>
                <dd className="mt-0.5 text-sm break-words text-ink-900">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 rounded-xl bg-canvas p-4">
            <p className="text-xs font-medium text-ink-500">Data consent</p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
              <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
              {employee.consent?.respondedAt ? (
                <span className="text-ink-600">
                  {formatDateTime(employee.consent.respondedAt)}
                  {employee.consent.language ? ` · ${LANGUAGE_NAMES[employee.consent.language]}` : ""}
                </span>
              ) : employee.consent_requested_at ? (
                <span className="text-ink-600">Sent {formatDateTime(employee.consent_requested_at)}</span>
              ) : null}
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </>
      ) : null}
    </Modal>
  );
}
