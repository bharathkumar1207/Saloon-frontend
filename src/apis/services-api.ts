import { adminApiClient, apiClient, uploadFile } from "./api-client";

export type Service = {
  id: string;
  category: string;
  name: string;
  description: string | null;
  price: string;
  duration_minutes: number | null;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export function listServices(includeInactive = false): Promise<Service[]> {
  return adminApiClient<Service[]>("/api/services/list", {
    method: "POST",
    body: { includeInactive },
  });
}

export type PagedResult<T> = { items: T[]; total: number };

export type ListServicesPagedInput = {
  page?: number;
  pageSize?: number;
  search?: string;
  category?: string;
  status?: "active" | "inactive";
};

export function listServicesPaged(input: ListServicesPagedInput): Promise<PagedResult<Service>> {
  return adminApiClient<PagedResult<Service>>("/api/services/list-paged", {
    method: "POST",
    body: input,
  });
}

export type ServiceStats = {
  total: number;
  active: number;
  inactive: number;
  categories: number;
};

export function getServiceStats(): Promise<ServiceStats> {
  return adminApiClient<ServiceStats>("/api/services/stats", { method: "POST" });
}

export function listServiceCategories(): Promise<string[]> {
  return adminApiClient<string[]>("/api/services/categories", { method: "POST" });
}

// Public, read-only — the same active services the admin Services page
// manages, for the public Services/Featured-Services/booking pages. No
// auth, so always active-only regardless of what's passed.
export function listServiceCatalog(): Promise<Service[]> {
  return apiClient<Service[]>("/api/service-catalog/list", { method: "POST" });
}

export type CreateServiceInput = {
  category: string;
  name: string;
  description?: string | null;
  price: number;
  durationMinutes?: number | null;
  imageUrl?: string | null;
};

export function createService(input: CreateServiceInput): Promise<Service> {
  return adminApiClient<Service>("/api/services/create", { method: "POST", body: input });
}

export type UpdateServiceInput = Partial<{
  category: string;
  name: string;
  description: string | null;
  price: number;
  durationMinutes: number | null;
  imageUrl: string | null;
  isActive: boolean;
}>;

export function updateService(id: string, input: UpdateServiceInput): Promise<Service> {
  return adminApiClient<Service>("/api/services/update", {
    method: "POST",
    body: { id, ...input },
  });
}

export function deleteService(id: string): Promise<void> {
  return adminApiClient<void>("/api/services/delete", { method: "POST", body: { id } });
}

export function uploadServiceImage(
  file: File,
  serviceName?: string,
  category?: string,
): Promise<{ url: string }> {
  return uploadFile<{ url: string }>("/api/uploads", file, serviceName, category);
}
