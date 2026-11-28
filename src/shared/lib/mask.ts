// Same masking as the server (src/services/utils/mask.ts). Values that are
// already masked are returned unchanged.
export function maskPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  if (/[•*]/.test(phone)) return phone;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return "•".repeat(digits.length);
  return `${digits[0]}${"•".repeat(5)}${digits.slice(6)}`;
}

export function maskEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  if (/[•*]/.test(email)) return email;
  const at = email.lastIndexOf("@");
  if (at <= 0) return "****";
  const local = email.slice(0, at);
  const hide = Math.min(local.length - 1, local.length > 6 ? 4 : 3);
  return `${local.slice(0, local.length - hide)}${"*".repeat(Math.max(hide, 1))}${email.slice(at)}`;
}
