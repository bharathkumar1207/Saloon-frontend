export const websiteRoutes = {
  home: "/",
  services: "/services",
  gallery: "/gallery",
  about: "/about",
  booking: "/booking",
  contact: "/contact",
  // Unlisted — reached only via the QR code on printed receipts, never
  // linked from the site's nav or sitemap.
  review: "/review",
} as const;

export const managementRoutes = {
  login: "/admin/login",
  dashboard: "/admin/dashboard",
  billing: "/admin/billing",
  bills: "/admin/bills",
  billDetailPattern: "/admin/bills/:id",
  billDetail: (id: string) => `/admin/bills/${id}`,
  appointments: "/admin/appointments",
  customers: "/admin/customers",
  reviews: "/admin/reviews",
  services: "/admin/services",
  employees: "/admin/employees",
  portalUsers: "/admin/portal-users",
  expenses: "/admin/expenses",
  backup: "/admin/backup",
  whatsappSettings: "/admin/whatsapp-settings",
  activityLogs: "/admin/activity-logs",
  settings: "/admin/settings",
} as const;

export function managementHomeRoute(role: "manager" | "employee"): string {
  return role === "manager" ? managementRoutes.dashboard : managementRoutes.billing;
}
