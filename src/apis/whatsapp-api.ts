import { adminApiClient } from "./api-client";

export type WhatsappStatus = "idle" | "connecting" | "qr" | "ready";

export type WhatsappState = {
  status: WhatsappStatus;
  qrDataUrl: string | null;
  phoneNumber: string | null;
  error?: string | null;
};

export function getWhatsappStatus(): Promise<WhatsappState> {
  return adminApiClient<WhatsappState>("/api/whatsapp/status", { method: "POST" });
}

export function startWhatsapp(): Promise<WhatsappState> {
  return adminApiClient<WhatsappState>("/api/whatsapp/start", { method: "POST" });
}

export function logoutWhatsapp(): Promise<WhatsappState> {
  return adminApiClient<WhatsappState>("/api/whatsapp/logout", { method: "POST" });
}
