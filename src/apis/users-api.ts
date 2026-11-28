import { adminApiClient, apiClient } from "./api-client";

export type UserRole = "manager" | "employee";
export type TwoFactorMethod = "email" | "whatsapp" | "both";

export const TWO_FACTOR_METHOD_LABELS: Record<TwoFactorMethod, string> = {
  email: "Email",
  whatsapp: "WhatsApp",
  both: "Email + WhatsApp",
};

export type SafeUser = {
  id: string;
  name: string;
  username: string;
  email: string | null;
  phone: string;
  role: UserRole;
  is_active: boolean;
  initial_login: boolean;
  two_factor_enabled: boolean;
  two_factor_method: TwoFactorMethod;
  created_at: string;
  updated_at: string;
};

export type LoginResult = { user: SafeUser };

export type LoginCodeDelivery = {
  channels: ("email" | "whatsapp")[];
  destinations: string[];
};

// Accounts with two-step sign-in get this instead of a session: a code was
// sent, and challengeToken goes back with it to /login/verify.
export type TwoFactorChallenge = LoginCodeDelivery & {
  twoFactorRequired: true;
  challengeToken: string;
};

// identifier can be an email, mobile number, or username.
export function login(identifier: string, password: string): Promise<LoginResult | TwoFactorChallenge> {
  return apiClient<LoginResult | TwoFactorChallenge>("/api/auth/login", {
    method: "POST",
    body: { identifier, password },
  });
}

export function verifyLoginCode(challengeToken: string, code: string): Promise<LoginResult> {
  return apiClient<LoginResult>("/api/auth/login/verify", {
    method: "POST",
    body: { challengeToken, code },
  });
}

export function resendLoginCode(challengeToken: string): Promise<LoginCodeDelivery> {
  return apiClient<LoginCodeDelivery>("/api/auth/login/resend", {
    method: "POST",
    body: { challengeToken },
  });
}

export function updateTwoFactor(input: {
  enabled: boolean;
  method: TwoFactorMethod;
  currentPassword: string;
}): Promise<SafeUser> {
  return adminApiClient<SafeUser>("/api/auth/two-factor", { method: "POST", body: input });
}

export function logout(): Promise<void> {
  return apiClient<void>("/api/auth/logout", { method: "POST" });
}

// Renews the session cookie - called while someone is actively using the portal.
export function keepAlive(): Promise<void> {
  return adminApiClient<void>("/api/auth/keep-alive", { method: "POST" });
}

export function fetchMe(): Promise<SafeUser> {
  return adminApiClient<SafeUser>("/api/auth/me", { method: "POST" });
}

export function listUsers(): Promise<SafeUser[]> {
  return adminApiClient<SafeUser[]>("/api/users/list", { method: "POST" });
}

export type PagedResult<T> = { items: T[]; total: number };

export type ListUsersPagedInput = {
  page?: number;
  pageSize?: number;
  search?: string;
  role?: UserRole;
  status?: "active" | "inactive";
};

export function listUsersPaged(input: ListUsersPagedInput): Promise<PagedResult<SafeUser>> {
  return adminApiClient<PagedResult<SafeUser>>("/api/users/list-paged", {
    method: "POST",
    body: input,
  });
}

export type UserStats = {
  total: number;
  managers: number;
  employees: number;
  active: number;
};

export function getUserStats(): Promise<UserStats> {
  return adminApiClient<UserStats>("/api/users/stats", { method: "POST" });
}

export type CreateUserInput = {
  name: string;
  username: string;
  email?: string | null;
  phone: string;
  password: string;
  role: UserRole;
};

export function createUser(input: CreateUserInput): Promise<SafeUser> {
  return adminApiClient<SafeUser>("/api/users/create", { method: "POST", body: input });
}

export type UpdateUserInput = Partial<{
  name: string;
  username: string;
  email: string | null;
  phone: string;
  role: UserRole;
  isActive: boolean;
  twoFactorEnabled: boolean;
  twoFactorMethod: TwoFactorMethod;
}>;

export function updateUser(id: string, input: UpdateUserInput): Promise<SafeUser> {
  return adminApiClient<SafeUser>("/api/users/update", {
    method: "POST",
    body: { id, ...input },
  });
}

export function deleteUser(id: string): Promise<void> {
  return adminApiClient<void>("/api/users/delete", { method: "POST", body: { id } });
}

// Admin resetting someone else's password (e.g. they're locked out) —
// forces them to choose their own password again at next login.
export function resetUserPassword(id: string, newPassword: string): Promise<SafeUser> {
  return adminApiClient<SafeUser>("/api/users/reset-password", {
    method: "POST",
    body: { id, newPassword },
  });
}

export type UpdateProfileInput = Partial<{
  name: string;
  phone: string;
  email: string | null;
}>;

export function updateProfile(input: UpdateProfileInput): Promise<SafeUser> {
  return adminApiClient<SafeUser>("/api/auth/update-profile", { method: "POST", body: input });
}

export function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  return adminApiClient<void>("/api/auth/change-password", {
    method: "POST",
    body: { currentPassword, newPassword },
  });
}

// identifier can be an email or mobile number (username isn't a reset
// channel — forgot password implies they don't remember their login ID
// might be a username/typo, but email/phone are what we can actually
// deliver a code to).
export function requestPasswordReset(identifier: string): Promise<void> {
  return apiClient<void>("/api/auth/request-password-reset", {
    method: "POST",
    body: { identifier },
  });
}

export function confirmPasswordReset(
  identifier: string,
  otp: string,
  newPassword: string,
): Promise<void> {
  return apiClient<void>("/api/auth/confirm-password-reset", {
    method: "POST",
    body: { identifier, otp, newPassword },
  });
}

// Manager-only: real phone/email behind the masked values (logged).
export function revealUserContact(id: string): Promise<{ phone: string; email: string | null }> {
  return adminApiClient<{ phone: string; email: string | null }>("/api/users/reveal", { method: "POST", body: { id } });
}
