import { adminApiClient } from "./api-client";

export type Employee = {
  id: string;
  user_id: string | null;
  name: string;
  mobile: string;
  designation: string | null;
  salary: string | null;
  joined_date: string | null;
  aadhar_number: string | null;
  address: string | null;
  email: string | null;
  date_of_birth: string | null;
  gender: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  bank_account_number: string | null;
  bank_ifsc: string | null;
  is_active: boolean;
  // Staff data consent (DPDP) - their answer on the WhatsApp consent link.
  consent_status: "not_asked" | "pending" | "given" | "declined";
  consent: { response: "accepted" | "declined"; respondedAt: string; language: "en" | "te" | "hi" | null } | null;
  consent_requested_at: string | null;
  created_at: string;
  updated_at: string;
};

export function listEmployees(includeInactive = false): Promise<Employee[]> {
  return adminApiClient<Employee[]>("/api/employees/list", {
    method: "POST",
    body: { includeInactive },
  });
}

export type PagedResult<T> = { items: T[]; total: number };

export type ListEmployeesPagedInput = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: "active" | "inactive";
};

export function listEmployeesPaged(input: ListEmployeesPagedInput): Promise<PagedResult<Employee>> {
  return adminApiClient<PagedResult<Employee>>("/api/employees/list-paged", {
    method: "POST",
    body: input,
  });
}

export type EmployeeStats = {
  total: number;
  active: number;
  inactive: number;
};

export function getEmployeeStats(): Promise<EmployeeStats> {
  return adminApiClient<EmployeeStats>("/api/employees/stats", { method: "POST" });
}

export type CreateEmployeeInput = {
  name: string;
  mobile: string;
  designation?: string | null;
  salary?: number | null;
  joinedDate?: string | null;
  aadharNumber?: string | null;
  address?: string | null;
  email?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  bankAccountNumber?: string | null;
  bankIfsc?: string | null;
};

export type CreateEmployeeResult = Employee & { consentRequest: { sent: boolean; error?: string } | null };

// sendConsent: also send the staff data consent link on WhatsApp.
export function createEmployee(input: CreateEmployeeInput & { sendConsent?: boolean }): Promise<CreateEmployeeResult> {
  return adminApiClient<CreateEmployeeResult>("/api/employees/create", { method: "POST", body: input });
}

export function sendEmployeeConsent(id: string): Promise<void> {
  return adminApiClient<void>("/api/employees/send-consent", { method: "POST", body: { id } });
}

export type UpdateEmployeeInput = Partial<CreateEmployeeInput & { isActive: boolean }>;

export function updateEmployee(id: string, input: UpdateEmployeeInput): Promise<Employee> {
  return adminApiClient<Employee>("/api/employees/update", {
    method: "POST",
    body: { id, ...input },
  });
}

export function deleteEmployee(id: string): Promise<void> {
  return adminApiClient<void>("/api/employees/delete", { method: "POST", body: { id } });
}

// ---- Performance analytics (manager-only) ----------------------------------
export type PerformanceBucket = "hour" | "day" | "month";

export type EmployeePerformanceRow = {
  employee_id: string;
  employee_name: string;
  designation: string | null;
  is_active: boolean;
  revenue: number;
  services: number;
  bills: number;
  customers: number;
  active_days: number;
  prev_revenue: number | null;
  prev_services: number | null;
};

export type EmployeePerformance = {
  bucket: PerformanceBucket;
  rangeStart: string | null;
  rangeEnd: string;
  previousRange: { from: string; to: string } | null;
  employees: EmployeePerformanceRow[];
  trend: { employee_id: string; key: string; revenue: number; services: number }[];
  services: { employee_id: string; service: string; category: string | null; count: number; revenue: number }[];
  weekdays: { employee_id: string; dow: number; services: number; revenue: number }[];
  hours: { employee_id: string; hour: number; services: number; revenue: number }[];
};

export function getEmployeePerformance(range: { from?: string; to?: string }): Promise<EmployeePerformance> {
  return adminApiClient<EmployeePerformance>("/api/employees/performance", { method: "POST", body: range });
}

// Manager-only: real contact/ID details behind the masked values (logged).
export type EmployeePrivateDetails = {
  mobile: string;
  email: string | null;
  aadhar_number: string | null;
  bank_account_number: string | null;
  emergency_contact_phone: string | null;
};

export function revealEmployeeDetails(id: string): Promise<EmployeePrivateDetails> {
  return adminApiClient<EmployeePrivateDetails>("/api/employees/reveal", { method: "POST", body: { id } });
}
