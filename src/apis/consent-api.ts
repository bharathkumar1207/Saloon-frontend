import { adminApiClient, apiClient } from "./api-client";

export type ConsentLanguage = "en" | "te" | "hi";
export type ConsentStatus = "not_asked" | "pending" | "given" | "declined" | "withdrawn";

export type ConsentChoices = {
  whatsappService: boolean;
  marketingWhatsapp: boolean;
  marketingEmail: boolean;
  reviewRequests: boolean;
};

export type ConsentPageData = {
  firstName: string | null;
  hasEmail: boolean;
  status: ConsentStatus;
  choices: ConsentChoices;
  noticeVersion: string;
};

// Public - the page opened from the link in the customer's WhatsApp.
export function viewConsent(token: string): Promise<ConsentPageData> {
  return apiClient<ConsentPageData>("/api/consent/view", { method: "POST", body: { token } });
}

export function saveConsent(
  token: string,
  choices: ConsentChoices & { language: ConsentLanguage },
): Promise<{ accepted: boolean }> {
  return apiClient<{ accepted: boolean }>("/api/consent/save", { method: "POST", body: { token, ...choices } });
}

// Staff
export type ConsentSettings = { enabled: boolean; noticeVersion: string; updatedAt: string };

export function getConsentSettings(): Promise<ConsentSettings> {
  return adminApiClient<ConsentSettings>("/api/consent-settings/get", { method: "POST" });
}

export function updateConsentSettings(enabled: boolean): Promise<ConsentSettings> {
  return adminApiClient<ConsentSettings>("/api/consent-settings/update", { method: "POST", body: { enabled } });
}

export type ConsentEvent = {
  id: string;
  action: string;
  choices: (ConsentChoices & { language?: ConsentLanguage }) | null;
  notice_version: string | null;
  source: string;
  actor_name: string | null;
  created_at: string;
};

export function getConsentHistory(customerId: string): Promise<ConsentEvent[]> {
  return adminApiClient<ConsentEvent[]>("/api/consent-settings/history", { method: "POST", body: { customerId } });
}

export function withdrawConsent(customerId: string): Promise<void> {
  return adminApiClient<void>("/api/consent-settings/withdraw", { method: "POST", body: { customerId } });
}
