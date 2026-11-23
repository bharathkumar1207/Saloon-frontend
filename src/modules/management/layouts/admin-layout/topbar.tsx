import { useLocation } from "react-router-dom";
import { managementRoutes } from "../../../../setup/routes";
import { useAuth } from "../../auth/auth-context";
import { LogoutIcon } from "../../../../shared/components/icons/icons";
import logo from "../../../../assets/logo.png";

const PAGE_TITLES: { path: string; title: string }[] = [
  { path: managementRoutes.dashboard, title: "Dashboard" },
  { path: managementRoutes.billing, title: "New Bill" },
  { path: managementRoutes.bills, title: "Bills" },
  { path: managementRoutes.appointments, title: "Appointments" },
  { path: managementRoutes.customers, title: "Customers" },
  { path: managementRoutes.reviews, title: "Reviews" },
  { path: managementRoutes.services, title: "Services" },
  { path: managementRoutes.employees, title: "Employees" },
  { path: managementRoutes.portalUsers, title: "Portal Users" },
  { path: managementRoutes.expenses, title: "Expenses" },
  { path: managementRoutes.backup, title: "Backup & Restore" },
  { path: managementRoutes.whatsappSettings, title: "WhatsApp Settings" },
  { path: managementRoutes.activityLogs, title: "Activity Logs" },
  { path: managementRoutes.settings, title: "Settings" },
];

function pageTitleFor(pathname: string): string {
  if (pathname.startsWith("/admin/bills/")) return "Bill Detail";
  return PAGE_TITLES.find((entry) => entry.path === pathname)?.title ?? "";
}

function MenuIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-5 w-5">
      <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

function CollapseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-5 w-5">
      <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" />
      <path strokeLinecap="round" d="M9.5 4.5v15" />
    </svg>
  );
}

type TopbarProps = {
  onOpenMenu: () => void;
  onToggleCollapsed: () => void;
};

export function Topbar({ onOpenMenu, onToggleCollapsed }: TopbarProps) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const pageTitle = pageTitleFor(location.pathname);

  return (
    <div className="flex items-center justify-between gap-3 border-b border-ink-200 bg-background px-4 py-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-ink-200 text-ink-700 hover:bg-ink-100 lg:hidden"
        >
          <MenuIcon />
        </button>
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label="Toggle sidebar"
          className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-md border border-ink-200 text-ink-700 hover:bg-ink-100 lg:flex"
        >
          <CollapseIcon />
        </button>

        <img src={logo} alt="Vismaya" className="h-7 w-auto shrink-0" />
        <span className="shrink-0 text-base font-semibold tracking-tight text-ink-900">Vismaya</span>
        {pageTitle ? (
          <>
            <span className="hidden text-ink-300 sm:inline">/</span>
            <h1 className="hidden truncate text-base font-medium text-ink-600 sm:block">{pageTitle}</h1>
          </>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm leading-tight font-medium text-ink-900">{user?.name}</p>
          <p className="text-xs text-ink-500 capitalize">{user?.role}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          aria-label="Log out"
          className="flex items-center gap-1.5 rounded-md border border-ink-200 px-2.5 py-1.5 text-xs font-medium text-ink-600 hover:bg-ink-100 sm:px-3 sm:text-sm"
        >
          <LogoutIcon className="h-4 w-4" />
          <span className="hidden sm:inline">Log out</span>
        </button>
      </div>
    </div>
  );
}
