import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { managementRoutes } from "../../../../setup/routes";
import { useAuth } from "../../auth/auth-context";
import {
  DashboardIcon,
  BillingIcon,
  BillsIcon,
  ServicesIcon,
  AppointmentsIcon,
  CustomersIcon,
  ReviewsIcon,
  EmployeesIcon,
  PortalUsersIcon,
  ExpensesIcon,
  SettingsIcon,
  BackupIcon,
  WhatsappIcon,
  LogsIcon,
  LogoutIcon,
} from "../../../../shared/components/icons/icons";

function NavGroup({
  label,
  collapsed,
  children,
}: {
  label: string;
  collapsed: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      {/* Always rendered — collapsing is a desktop (lg:) icon-rail thing
          only. The mobile drawer always shows full labels regardless of
          the desktop collapsed state. */}
      <p
        className={`px-3 text-[0.65rem] font-semibold tracking-wide text-ink-400 uppercase ${
          collapsed ? "lg:hidden" : ""
        }`}
      >
        {label}
      </p>
      {children}
    </div>
  );
}

function NavItem({
  to,
  icon,
  label,
  collapsed,
  onClick,
}: {
  to: string;
  icon: ReactNode;
  label: string;
  collapsed: boolean;
  onClick: () => void;
}) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition ${
          collapsed ? "lg:justify-center" : ""
        } ${isActive ? "bg-ink-900 text-background" : "text-ink-600 hover:bg-ink-100"}`
      }
    >
      {icon}
      <span className={collapsed ? "lg:hidden" : ""}>{label}</span>
    </NavLink>
  );
}

type SidebarProps = {
  isMenuOpen: boolean;
  onClose: () => void;
  isCollapsed: boolean;
};

export function Sidebar({ isMenuOpen, onClose, isCollapsed }: SidebarProps) {
  const { user, logout } = useAuth();
  const isManager = user?.role === "manager";

  return (
    <>
      {isMenuOpen ? (
        <div
          className="fixed inset-0 z-40 bg-ink-900/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-ink-200 bg-background p-4 transition-[transform,width] duration-200 lg:static lg:z-auto lg:translate-x-0 ${
          isMenuOpen ? "translate-x-0" : "-translate-x-full"
        } ${isCollapsed ? "lg:w-20" : "lg:w-60"}`}
      >
        <div
          className={`flex items-center gap-2 border-b border-ink-200 px-2 pb-4 ${
            isCollapsed ? "lg:justify-center" : "justify-between"
          }`}
        >
          <div className={`flex min-w-0 items-center gap-2 ${isCollapsed ? "lg:gap-0" : ""}`}>
            {/* Logo placeholder — a different logo goes here later. */}
            <div className={`min-w-0 ${isCollapsed ? "lg:hidden" : ""}`}>
              <p className="truncate text-sm leading-tight font-semibold text-ink-900">
                Sri Lakshmi Varahi Enterprises
              </p>
              <p className="mt-0.5 text-xs text-ink-500">Management Portal</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className={`flex h-8 w-8 shrink-0 items-center justify-center text-ink-500 lg:hidden ${
              isCollapsed ? "lg:hidden" : ""
            }`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-5 w-5">
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-4 overflow-y-auto overflow-x-hidden pt-4">
          {isManager ? (
            <NavGroup label="Overview" collapsed={isCollapsed}>
              <NavItem
                to={managementRoutes.dashboard}
                icon={<DashboardIcon />}
                label="Dashboard"
                collapsed={isCollapsed}
                onClick={onClose}
              />
            </NavGroup>
          ) : null}

          <NavGroup label="Billing" collapsed={isCollapsed}>
            <NavItem
              to={managementRoutes.billing}
              icon={<BillingIcon />}
              label="New Bill"
              collapsed={isCollapsed}
              onClick={onClose}
            />
            <NavItem
              to={managementRoutes.bills}
              icon={<BillsIcon />}
              label="Bills"
              collapsed={isCollapsed}
              onClick={onClose}
            />
            {isManager ? (
              <NavItem
                to={managementRoutes.services}
                icon={<ServicesIcon />}
                label="Services"
                collapsed={isCollapsed}
                onClick={onClose}
              />
            ) : null}
          </NavGroup>

          {isManager ? (
            <>
              <NavGroup label="Clients" collapsed={isCollapsed}>
                <NavItem
                  to={managementRoutes.appointments}
                  icon={<AppointmentsIcon />}
                  label="Appointments"
                  collapsed={isCollapsed}
                  onClick={onClose}
                />
                <NavItem
                  to={managementRoutes.customers}
                  icon={<CustomersIcon />}
                  label="Customers"
                  collapsed={isCollapsed}
                  onClick={onClose}
                />
                <NavItem
                  to={managementRoutes.reviews}
                  icon={<ReviewsIcon />}
                  label="Reviews"
                  collapsed={isCollapsed}
                  onClick={onClose}
                />
              </NavGroup>

              <NavGroup label="Staff & Admin" collapsed={isCollapsed}>
                <NavItem
                  to={managementRoutes.employees}
                  icon={<EmployeesIcon />}
                  label="Employees"
                  collapsed={isCollapsed}
                  onClick={onClose}
                />
                <NavItem
                  to={managementRoutes.portalUsers}
                  icon={<PortalUsersIcon />}
                  label="Portal Users"
                  collapsed={isCollapsed}
                  onClick={onClose}
                />
                <NavItem
                  to={managementRoutes.expenses}
                  icon={<ExpensesIcon />}
                  label="Expenses"
                  collapsed={isCollapsed}
                  onClick={onClose}
                />
              </NavGroup>

              <NavGroup label="System" collapsed={isCollapsed}>
                <NavItem
                  to={managementRoutes.backup}
                  icon={<BackupIcon />}
                  label="Backup & Restore"
                  collapsed={isCollapsed}
                  onClick={onClose}
                />
                <NavItem
                  to={managementRoutes.whatsappSettings}
                  icon={<WhatsappIcon />}
                  label="WhatsApp Settings"
                  collapsed={isCollapsed}
                  onClick={onClose}
                />
                <NavItem
                  to={managementRoutes.activityLogs}
                  icon={<LogsIcon />}
                  label="Activity Logs"
                  collapsed={isCollapsed}
                  onClick={onClose}
                />
              </NavGroup>
            </>
          ) : null}

          <NavGroup label="Account" collapsed={isCollapsed}>
            <NavItem
              to={managementRoutes.settings}
              icon={<SettingsIcon />}
              label="Settings"
              collapsed={isCollapsed}
              onClick={onClose}
            />
          </NavGroup>
        </nav>

        <div className="border-t border-ink-200 pt-4">
          <div className={isCollapsed ? "lg:hidden" : ""}>
            <p className="truncate px-2 text-sm font-medium text-ink-900">{user?.name}</p>
            <p className="px-2 text-xs text-ink-500 capitalize">{user?.role}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            title={isCollapsed ? "Log out" : undefined}
            className={`mt-2 flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium text-ink-600 hover:bg-ink-100 ${
              isCollapsed ? "lg:justify-center" : ""
            }`}
          >
            <LogoutIcon />
            <span className={isCollapsed ? "lg:hidden" : ""}>Log out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
