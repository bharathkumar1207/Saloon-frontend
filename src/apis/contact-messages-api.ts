import { adminApiClient, apiClient } from "./api-client";

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  is_read: boolean;
  read_by: string | null;
  read_by_name: string | null;
  read_at: string | null;
  created_at: string;
};

export type CreateContactMessageInput = {
  name: string;
  email: string;
  phone?: string;
  message: string;
};

// Public — the Contact page's "Send us a message" form.
export function createContactMessage(input: CreateContactMessageInput): Promise<{ id: string }> {
  return apiClient<{ id: string }>("/api/contact-messages/create", { method: "POST", body: input });
}

export type PagedResult<T> = { items: T[]; total: number };

export type ListContactMessagesInput = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: "unread" | "read";
};

export function listContactMessagesPaged(input: ListContactMessagesInput): Promise<PagedResult<ContactMessage>> {
  return adminApiClient<PagedResult<ContactMessage>>("/api/contact-messages/list-paged", {
    method: "POST",
    body: input,
  });
}

export type ContactMessageStats = {
  total: number;
  unread: number;
  today: number;
};

export function getContactMessageStats(): Promise<ContactMessageStats> {
  return adminApiClient<ContactMessageStats>("/api/contact-messages/stats", { method: "POST" });
}

export function setContactMessageRead(id: string, isRead: boolean): Promise<ContactMessage> {
  return adminApiClient<ContactMessage>("/api/contact-messages/set-read", {
    method: "POST",
    body: { id, isRead },
  });
}

export function deleteContactMessage(id: string): Promise<void> {
  return adminApiClient<void>("/api/contact-messages/delete", { method: "POST", body: { id } });
}
