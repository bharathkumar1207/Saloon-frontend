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

// Fired when the server says the session is gone (expired / signed out
// elsewhere) - the auth context listens and returns the user to the login page.
export const SESSION_EXPIRED_EVENT = "v4u:session-expired";
const SESSION_ERRORS = new Set(["Not authenticated", "Invalid or expired session"]);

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
    if (response.status === 401 && SESSION_ERRORS.has(message) && path !== "/api/auth/me") {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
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
// so the browser can add the correct multipart boundary itself. `category`
// and `name` are appended before `file` so the backend's folder/filename
// generation sees them — multer parses multipart fields in order.
export async function uploadFile<TResponse>(
  path: string,
  file: File,
  name?: string,
  category?: string,
): Promise<TResponse> {
  const formData = new FormData();
  if (category) formData.append("category", category);
  if (name) formData.append("name", name);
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

// For a POST endpoint that streams back a binary file (e.g. a backup zip)
// instead of JSON — fetches it as a blob and triggers a normal browser
// "Save As" download, same as clicking a direct file link would.
export async function downloadFile(path: string, suggestedFileName: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `Request to ${path} failed with status ${response.status}`;
    throw new ApiError(response.status, message);
  }

  const disposition = response.headers.get("Content-Disposition");
  const fileNameMatch = disposition?.match(/filename="?([^"]+)"?/);
  const fileName = fileNameMatch?.[1] ?? suggestedFileName;

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// Same as downloadFile, but POSTs a JSON body — for endpoints that need to
// know *which* file to stream back (e.g. a specific backup record's id)
// rather than always returning the same thing.
export async function downloadFileWithBody(
  path: string,
  body: unknown,
  suggestedFileName: string,
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    credentials: "include",
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `Request to ${path} failed with status ${response.status}`;
    throw new ApiError(response.status, message);
  }

  const disposition = response.headers.get("Content-Disposition");
  const fileNameMatch = disposition?.match(/filename="?([^"]+)"?/);
  const fileName = fileNameMatch?.[1] ?? suggestedFileName;

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// For a multipart upload where the only file field is a generic file (not
// specifically a service image) plus arbitrary extra text fields — e.g.
// restoring from a backup zip with a typed confirmation alongside it.
export async function uploadFileWithFields<TResponse>(
  path: string,
  file: File,
  fields: Record<string, string>,
): Promise<TResponse> {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    formData.append(key, value);
  }
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    body: formData,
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
