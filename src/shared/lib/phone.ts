// Indian mobile numbers: 10 digits, first digit 6-9. Accepts common ways
// people type/paste them (spaces, dashes, a leading +91 or 0) — mirrors
// backend src/services/phone.ts so client and server agree.
const INDIAN_MOBILE_PATTERN = /^[6-9]\d{9}$/;

export function normalizePhone(rawPhone: string): string {
  let digits = rawPhone.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  return digits;
}

export function isValidPhone(rawPhone: string): boolean {
  return INDIAN_MOBILE_PATTERN.test(normalizePhone(rawPhone));
}

export const PHONE_ERROR_MESSAGE = "Enter a valid 10-digit mobile number";
