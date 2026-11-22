// Mirrors backend src/services/username.ts so client and server agree.
const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidUsername(raw: string): boolean {
  return USERNAME_PATTERN.test(normalizeUsername(raw));
}

export const USERNAME_ERROR_MESSAGE =
  "Username must be 3-20 characters: lowercase letters, numbers, and underscores only";

// Suggests a username from a display name — lowercased, non-alphanumeric
// collapsed to underscores, trimmed. Editable before saving; uniqueness
// is enforced server-side.
export function suggestUsername(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 20);
  return base.length >= 3 ? base : (base + "_user").slice(0, 20);
}
