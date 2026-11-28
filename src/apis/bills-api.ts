import { adminApiClient } from "./api-client";

export type PaymentMethod = "cash" | "card" | "upi" | "other";
export type PaymentStatus = "paid" | "pending" | "partial";

export type TaxComponent = {
  name: string;
  percent: number;
  amount: number;
};

export type Bill = {
  id: string;
  bill_number: string;
  appointment_id: string | null;
  customer_id: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  subtotal: string;
  discount: string;
  tax: TaxComponent[];
  total: string;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  created_by: string | null;
  created_by_name: string | null;
  created_at: string;
  updated_at: string;
};

export type BillItem = {
  id: string;
  bill_id: string;
  service_id: string;
  employee_id: string;
  description: string;
  price: string;
  quantity: number;
  created_at: string;
};

export function listBills(): Promise<Bill[]> {
  return adminApiClient<Bill[]>("/api/bills/list", { method: "POST" });
}

export type PagedResult<T> = { items: T[]; total: number };

export type ListBillsPagedInput = {
  page?: number;
  pageSize?: number;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
};

// Backend-paginated/filtered — avoids pulling the whole table into the
// browser for a search/filter that the database can do far more cheaply.
export function listBillsPaged(input: ListBillsPagedInput): Promise<PagedResult<Bill>> {
  return adminApiClient<PagedResult<Bill>>("/api/bills/list-paged", { method: "POST", body: input });
}

export type BillStats = {
  today: { count: number; total: number };
  month: { count: number; total: number };
  allTime: { count: number; total: number };
};

export function getBillStats(): Promise<BillStats> {
  return adminApiClient<BillStats>("/api/bills/stats", { method: "POST" });
}

export function getBill(id: string): Promise<Bill & { items: BillItem[] }> {
  return adminApiClient<Bill & { items: BillItem[] }>("/api/bills/get", {
    method: "POST",
    body: { id },
  });
}

export type CreateBillItemInput = {
  serviceId: string;
  employeeId: string;
  description: string;
  price: number;
  quantity?: number;
};

export type TaxComponentConfig = {
  name: string;
  percent: number;
};

export type CreateBillInput = {
  appointmentId?: string | null;
  // Customer details are entirely optional. When given, the backend finds
  // the customer by phone (or email as a fallback) and reuses it, or
  // creates a new one — never duplicates.
  customerName?: string | null;
  customerPhone?: string | null;
  customerEmail?: string | null;
  discount?: number;
  // Percent-only — if omitted, the backend uses the configured defaults
  // from tax-settings-api. The actual ₹ amounts are always computed
  // server-side from the real subtotal/discount.
  taxComponents?: TaxComponentConfig[];
  // Phone matched a saved customer and staff chose to overwrite their
  // saved name/email with what's typed on this bill.
  updateCustomerDetails?: boolean;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  items: CreateBillItemInput[];
};

export function createBill(input: CreateBillInput): Promise<{ bill: Bill; items: BillItem[] }> {
  return adminApiClient<{ bill: Bill; items: BillItem[] }>("/api/bills/create", {
    method: "POST",
    body: input,
  });
}

// "consent_requested": the customer hasn't accepted WhatsApp messages yet, so
// they were sent the consent link and the bill goes out once they accept.
export type SendBillOutcome = "sent" | "consent_requested" | "awaiting_consent";

export function sendBillWhatsapp(id: string): Promise<{ outcome: SendBillOutcome }> {
  return adminApiClient<{ outcome: SendBillOutcome }>("/api/bills/send-whatsapp", { method: "POST", body: { id } });
}

export type EmployeeRevenue = {
  employee_id: string;
  employee_name: string;
  total_revenue: string;
  services_count: string;
};

export function getRevenueByEmployee(range?: {
  from?: string;
  to?: string;
}): Promise<EmployeeRevenue[]> {
  return adminApiClient<EmployeeRevenue[]>("/api/bills/revenue-by-employee", {
    method: "POST",
    body: range ?? {},
  });
}

// Real customer phone/email on a bill (lists and details show them masked).
// The server logs every call.
export function revealBillContact(id: string): Promise<{ phone: string | null; email: string | null }> {
  return adminApiClient<{ phone: string | null; email: string | null }>("/api/bills/reveal", {
    method: "POST",
    body: { id },
  });
}
