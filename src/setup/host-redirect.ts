// Splits one build across two domains:
//   admin.vismaya4u.in  -> management portal only (opens straight into it)
//   vismaya4u.in / testing... -> public site; any /admin link jumps to the admin domain
// Set VITE_ADMIN_HOST (e.g. admin.vismaya4u.in) at build time. Left empty
// (local dev), nothing is redirected.
const ADMIN_HOST = (import.meta.env.VITE_ADMIN_HOST as string | undefined)?.trim().toLowerCase();

// Returns true when the browser is being sent elsewhere (skip rendering).
export function redirectToCorrectHost(): boolean {
  if (!ADMIN_HOST) return false;
  const { hostname, pathname, search, hash, protocol } = window.location;
  const onAdminHost = hostname.toLowerCase() === ADMIN_HOST;
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");

  if (onAdminHost && !isAdminPath) {
    // Public pages are not served here; the receipt QR page is the one exception.
    if (pathname.startsWith("/review") || pathname.startsWith("/consent") || pathname.startsWith("/staff-consent") || pathname.startsWith("/privacy")) return false;
    window.location.replace(`/admin/dashboard${hash}`);
    return true;
  }
  if (!onAdminHost && isAdminPath) {
    if (hostname === "localhost" || hostname === "127.0.0.1") return false;
    window.location.replace(`${protocol}//${ADMIN_HOST}${pathname}${search}${hash}`);
    return true;
  }
  return false;
}
