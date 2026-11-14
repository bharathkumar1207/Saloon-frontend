import { adminApiClient } from "./api-client";

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export function listCustomers(): Promise<Customer[]> {
  return adminApiClient<Customer[]>("/api/customers/list", { method: "POST" });
}

export type CreateCustomerInput = {
  name: string;
  phone: string;
  email?: string | null;
  address?: string | null;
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
