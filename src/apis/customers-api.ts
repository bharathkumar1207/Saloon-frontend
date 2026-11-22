import { adminApiClient } from "./api-client";

// JSON so a location pin (lat/lng) can be added later without a schema
// change — line1 is the free-text address typed today.
export type CustomerAddress = {
  line1: string;
  line2?: string | null;
  landmark?: string | null;
  city?: string | null;
  pincode?: string | null;
  lat?: number | null;
  lng?: number | null;
};

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  address: CustomerAddress | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export function listCustomers(): Promise<Customer[]> {
  return adminApiClient<Customer[]>("/api/customers/list", { method: "POST" });
}

export type PagedResult<T> = { items: T[]; total: number };

export type ListCustomersPagedInput = {
  page?: number;
  pageSize?: number;
  search?: string;
};

// Backend-paginated/filtered — avoids pulling the whole roster into the
// browser for a search/filter the database can do far more cheaply.
export function listCustomersPaged(input: ListCustomersPagedInput): Promise<PagedResult<Customer>> {
  return adminApiClient<PagedResult<Customer>>("/api/customers/list-paged", {
    method: "POST",
    body: input,
  });
}

export type CustomerStats = {
  total: number;
  today: number;
  month: number;
};

export function getCustomerStats(): Promise<CustomerStats> {
  return adminApiClient<CustomerStats>("/api/customers/stats", { method: "POST" });
}

export type CreateCustomerInput = {
  name: string;
  phone: string;
  email?: string | null;
  address?: CustomerAddress | null;
  notes?: string | null;
};

export function createCustomer(input: CreateCustomerInput): Promise<Customer> {
  return adminApiClient<Customer>("/api/customers/create", { method: "POST", body: input });
}

export type UpdateCustomerInput = Partial<CreateCustomerInput>;

export function updateCustomer(id: string, input: UpdateCustomerInput): Promise<Customer> {
  return adminApiClient<Customer>("/api/customers/update", {
    method: "POST",
    body: { id, ...input },
  });
}

export function deleteCustomer(id: string): Promise<void> {
  return adminApiClient<void>("/api/customers/delete", { method: "POST", body: { id } });
}
