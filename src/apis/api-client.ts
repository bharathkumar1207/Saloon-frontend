export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000";

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiClient<TResponse>(
  path: string,
  { method = "GET", body }: RequestOptions = {},
): Promise<TResponse> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    credentials: "include",
  });

  if (response.status === 204) {
    return undefined as TResponse;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `Request to ${path} failed with status ${response.status}`;
    throw new ApiError(response.status, message);
  }

  return data as TResponse;
}

export function adminApiClient<TResponse>(
  path: string,
  options: RequestOptions = {},
): Promise<TResponse> {
  return apiClient<TResponse>(path, options);
}

// For multipart/form-data uploads — deliberately doesn't set Content-Type
// so the browser can add the correct multipart boundary itself.
export async function uploadFile<TResponse>(path: string, file: File): Promise<TResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    body: formData,
    credentials: "include",
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `Upload to ${path} failed with status ${response.status}`;
    throw new ApiError(response.status, message);
  }

  return data as TResponse;
}

// image_url from the API is a relative path like "/uploads/xyz.jpg" — the
// backend serves it from its own origin, not the frontend's.
export function resolveImageUrl(imageUrl: string | null): string | null {
  if (!imageUrl) return null;
  return `${API_BASE_URL}${imageUrl}`;
}
