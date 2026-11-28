import { useToast } from "../../../../shared/components/toast/toast-context";
import { EmployeeDetailsModal } from "./employee-details-modal";
import { EMPLOYEE_CONSENT_STATUS } from "./employee-consent-status";
import { RevealableContact } from "../../../../shared/components/revealable-contact/revealable-contact";
import { APP_TIME_ZONE } from "../../../../shared/lib/time-zone";
import { useEffect, useState, type FormEvent } from "react";
import * as employeesApi from "../../../../apis/employees-api";
import { ApiError } from "../../../../apis/api-client";
import { EmployeePerformance } from "./employee-performance";

function consentInfo(employee: { consent_status: keyof typeof EMPLOYEE_CONSENT_STATUS }) {
  return EMPLOYEE_CONSENT_STATUS[employee.consent_status] ?? EMPLOYEE_CONSENT_STATUS.not_asked;
}
import { PlusIcon, EmployeesIcon, EyeIcon } from "../../../../shared/components/icons/icons";
import { isValidPhone, PHONE_ERROR_MESSAGE } from "../../../../shared/lib/phone";
import { useDebouncedValue } from "../../../../shared/lib/use-debounced-value";
import { StatCard } from "../../../../shared/components/stat-card/stat-card";
import { StatusBadge } from "../../../../shared/components/status-badge/status-badge";
import { Pagination } from "../../../../shared/components/pagination/pagination";

type Tab = "roster" | "performance";

const PAGE_SIZE = 20;

const inputClasses =
  "mt-1 w-full border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

const emptyForm = {
  name: "",
  mobile: "",
  designation: "",
  salary: "",
  joinedDate: "",
  aadharNumber: "",
  address: "",
  email: "",
  dateOfBirth: "",
  gender: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  bankAccountNumber: "",
  bankIfsc: "",
};

export function EmployeesPage() {
  const [tab, setTab] = useState<Tab>("roster");
  const [employees, setEmployees] = useState<employeesApi.Employee[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<employeesApi.EmployeeStats | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sendConsent, setSendConsent] = useState(true);
  const [sendingConsentId, setSendingConsentId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<employeesApi.Employee | null>(null);
  const toast = useToast();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [page, setPage] = useState(1);

  function refreshStats() {
    employeesApi.getEmployeeStats().then(setStats);
  }

  function refreshList() {
    setIsLoading(true);
    return employeesApi
      .listEmployeesPaged({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined,
        status: statusFilter === "all" ? undefined : statusFilter,
      })
      .then((result) => {
        setEmployees(result.items);
        setTotal(result.total);
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    refreshStats();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    refreshList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, statusFilter]);

  function updateField(field: keyof typeof emptyForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!form.name.trim() || !form.mobile.trim()) {
      setError("Name and mobile are required.");
      return;
    }
    if (!isValidPhone(form.mobile)) {
      setError(PHONE_ERROR_MESSAGE);
      return;
    }
    if (form.emergencyContactPhone.trim() && !isValidPhone(form.emergencyContactPhone)) {
      setError(`Emergency contact phone: ${PHONE_ERROR_MESSAGE.toLowerCase()}`);
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await employeesApi.createEmployee({
        sendConsent,
        name: form.name.trim(),
        mobile: form.mobile.trim(),
        designation: form.designation.trim() || null,
        salary: form.salary ? Number(form.salary) : null,
        joinedDate: form.joinedDate || null,
        aadharNumber: form.aadharNumber.trim() || null,
        address: form.address.trim() || null,
        email: form.email.trim() || null,
        dateOfBirth: form.dateOfBirth || null,
        gender: form.gender || null,
        emergencyContactName: form.emergencyContactName.trim() || null,
        emergencyContactPhone: form.emergencyContactPhone.trim() || null,
        bankAccountNumber: form.bankAccountNumber.trim() || null,
        bankIfsc: form.bankIfsc.trim() || null,
      });
      if (created.consentRequest?.sent) {
        toast.success(`${created.name} added. Consent request sent on WhatsApp.`);
      } else if (created.consentRequest) {
        toast.error(`${created.name} added, but the consent request was not sent: ${created.consentRequest.error}`);
      } else {
        toast.success(`${created.name} added.`);
      }
      setForm(emptyForm);
      setSendConsent(true);
      setShowAddForm(false);
      await refreshList();
      refreshStats();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to add employee.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function sendConsentRequest(employee: employeesApi.Employee) {
    setSendingConsentId(employee.id);
    try {
      await employeesApi.sendEmployeeConsent(employee.id);
      toast.success(`Consent request sent to ${employee.name} on WhatsApp.`);
      await refreshList();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not send the consent request.");
    } finally {
      setSendingConsentId(null);
    }
  }

  async function toggleActive(employee: employeesApi.Employee) {
    await employeesApi.updateEmployee(employee.id, { isActive: !employee.is_active });
    await refreshList();
    refreshStats();
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Employees</h1>
          <p className="mt-1 text-sm text-muted">Staff roster - salary, contact, and HR details.</p>
        </div>
        {tab === "roster" ? (
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="btn-premium flex items-center gap-1.5 self-start bg-primary text-surface hover:bg-primary-600 sm:self-auto"
          >
            {showAddForm ? "Cancel" : (
              <>
                <PlusIcon className="h-4 w-4" /> Add Employee
              </>
            )}
          </button>
        ) : null}
      </div>

      <div className="mt-4 flex gap-1 border-b border-border">
        <button
          type="button"
          onClick={() => setTab("roster")}
          className={`px-4 py-2 text-sm font-medium transition ${
            tab === "roster"
              ? "border-b-2 border-foreground text-foreground"
              : "border-b-2 border-transparent text-muted hover:text-foreground"
          }`}
        >
          Roster
        </button>
        <button
          type="button"
          onClick={() => setTab("performance")}
          className={`px-4 py-2 text-sm font-medium transition ${
            tab === "performance"
              ? "border-b-2 border-foreground text-foreground"
              : "border-b-2 border-transparent text-muted hover:text-foreground"
          }`}
        >
          Performance
        </button>
      </div>

      {tab === "performance" ? (
        <div className="mt-6">
          <EmployeePerformance />
        </div>
      ) : null}

      {tab === "roster" && stats ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <StatCard label="Total Employees" value={stats.total} icon={<EmployeesIcon />} />
          <StatCard label="Active" value={stats.active} icon={<EmployeesIcon />} />
          <StatCard label="Inactive" value={stats.inactive} icon={<EmployeesIcon />} />
        </div>
      ) : null}

      {tab === "roster" ? (
        <div className="mt-6 flex flex-col gap-3 border border-border bg-surface p-4 sm:flex-row sm:flex-wrap sm:items-end">
          <label className="text-sm font-medium text-foreground sm:min-w-[200px] sm:flex-1">
            Search
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, mobile, or designation"
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Status
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
              className={inputClasses}
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
        </div>
      ) : null}

      {tab === "roster" && showAddForm ? (
        <form
          onSubmit={handleCreate}
          className="mt-6 border border-border bg-surface p-5"
        >
          <h2 className="font-semibold text-foreground">New Employee</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm font-medium text-foreground">
              Name
              <input
                value={form.name}
                onChange={(event) => updateField("name", event.target.value)}
                className={inputClasses}
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              Mobile
              <input
                value={form.mobile}
                onChange={(event) => updateField("mobile", event.target.value)}
                className={inputClasses}
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              Designation
              <input
                value={form.designation}
                onChange={(event) => updateField("designation", event.target.value)}
                placeholder="e.g. Senior Stylist"
                className={inputClasses}
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              Salary (monthly)
              <input
                type="number"
                min={0}
                value={form.salary}
                onChange={(event) => updateField("salary", event.target.value)}
                className={inputClasses}
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              Joined Date
              <input
                type="date"
                value={form.joinedDate}
                onChange={(event) => updateField("joinedDate", event.target.value)}
                className={inputClasses}
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              Date of Birth
              <input
                type="date"
                value={form.dateOfBirth}
                onChange={(event) => updateField("dateOfBirth", event.target.value)}
                className={inputClasses}
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              Gender
              <select
                value={form.gender}
                onChange={(event) => updateField("gender", event.target.value)}
                className={inputClasses}
              >
                <option value="">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="text-sm font-medium text-foreground">
              Aadhar Number
              <input
                value={form.aadharNumber}
                onChange={(event) => updateField("aadharNumber", event.target.value)}
                className={inputClasses}
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              Email (optional)
              <input
                type="email"
                value={form.email}
                onChange={(event) => updateField("email", event.target.value)}
                className={inputClasses}
              />
            </label>
            <label className="text-sm font-medium text-foreground sm:col-span-2 lg:col-span-3">
              Address
              <input
                value={form.address}
                onChange={(event) => updateField("address", event.target.value)}
                className={inputClasses}
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              Emergency Contact Name
              <input
                value={form.emergencyContactName}
                onChange={(event) => updateField("emergencyContactName", event.target.value)}
                className={inputClasses}
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              Emergency Contact Phone
              <input
                value={form.emergencyContactPhone}
                onChange={(event) => updateField("emergencyContactPhone", event.target.value)}
                className={inputClasses}
              />
            </label>
            <div />
            <label className="text-sm font-medium text-foreground">
              Bank Account Number
              <input
                value={form.bankAccountNumber}
                onChange={(event) => updateField("bankAccountNumber", event.target.value)}
                className={inputClasses}
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              Bank IFSC
              <input
                value={form.bankIfsc}
                onChange={(event) => updateField("bankIfsc", event.target.value)}
                className={inputClasses}
              />
            </label>
          </div>

          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl bg-canvas px-4 py-3">
            <input
              type="checkbox"
              checked={sendConsent}
              onChange={(event) => setSendConsent(event.target.checked)}
              className="mt-0.5 h-4 w-4"
            />
            <span>
              <span className="block text-sm font-medium text-ink-900">Send data consent request on WhatsApp</span>
              <span className="block text-xs text-ink-500">
                The employee gets a link to accept how the salon keeps their contact, Aadhaar and bank details.
              </span>
            </span>
          </label>

          {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-premium mt-4 bg-primary text-surface hover:bg-primary-600 disabled:opacity-60"
          >
            {isSubmitting ? "Adding…" : "Add Employee"}
          </button>
        </form>
      ) : null}

      {tab === "roster" ? (
      <>
      <div className="mt-6 overflow-x-auto border border-border bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Designation</th>
              <th className="px-4 py-3 font-medium">Mobile</th>
              <th className="px-4 py-3 font-medium">Joined</th>
              <th className="px-4 py-3 text-right font-medium">Salary</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Consent</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td className="px-4 py-4 text-muted" colSpan={8}>
                  Loading…
                </td>
              </tr>
            ) : employees.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-muted" colSpan={8}>
                  No employees yet.
                </td>
              </tr>
            ) : (
              employees.map((employee) => (
                <tr key={employee.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 text-foreground">{employee.name}</td>
                  <td className="px-4 py-3 text-muted">{employee.designation ?? "-"}</td>
                  <td className="px-4 py-3 text-muted">
                    <RevealableContact
                      phone={employee.mobile}
                      email={employee.email}
                      separator=" · "
                      onReveal={async () => {
                        const details = await employeesApi.revealEmployeeDetails(employee.id);
                        return { phone: details.mobile, email: details.email };
                      }}
                    />
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {employee.joined_date
                      ? new Date(employee.joined_date).toLocaleDateString(undefined, { timeZone: APP_TIME_ZONE })
                      : "-"}
                  </td>
                  <td className="px-4 py-3 text-right text-foreground">
                    {employee.salary ? `₹${Number(employee.salary).toFixed(2)}` : "-"}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(employee)}
                      title={employee.is_active ? "Click to deactivate" : "Click to activate"}
                      className="rounded-full transition hover:opacity-70"
                    >
                      <StatusBadge tone={employee.is_active ? "good" : "neutral"}>
                        {employee.is_active ? "Active" : "Deactivated"}
                      </StatusBadge>
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={consentInfo(employee).tone}>{consentInfo(employee).label}</StatusBadge>
                      {employee.consent_status !== "given" ? (
                        <button
                          type="button"
                          onClick={() => sendConsentRequest(employee)}
                          disabled={sendingConsentId === employee.id}
                          className="text-xs font-medium text-ink-700 underline hover:text-ink-900 disabled:opacity-60"
                        >
                          {sendingConsentId === employee.id
                            ? "Sending…"
                            : employee.consent_status === "not_asked"
                              ? "Send consent"
                              : "Resend"}
                        </button>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setViewing(employee)}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-ink-700 ring-1 ring-ink-200 transition hover:text-ink-900 hover:ring-ink-900"
                    >
                      <EyeIcon className="h-3.5 w-3.5" /> View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
      <EmployeeDetailsModal employee={viewing} onClose={() => setViewing(null)} />
      </>
      ) : null}
    </div>
  );
}
