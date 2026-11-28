import { COMPANY_NAME } from "../../../../setup/site-config";
import { useEffect, useState, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { managementRoutes } from "../../../../setup/routes";
import { useAuth } from "../../auth/auth-context";
import { initialsOf } from "../../../../shared/lib/initials";
import * as contactMessagesApi from "../../../../apis/contact-messages-api";
import { CONTACT_MESSAGES_CHANGED_EVENT } from "../../pages/messages-page/messages-events";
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
  MessagesIcon,
} from "../../../../shared/components/icons/icons";

const BUSINESS_NAME = COMPANY_NAME;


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
    <div className="flex flex-col gap-0.5">
      {/* Always rendered — collapsing is a desktop (lg:) icon-rail thing
          only. The mobile drawer always shows full labels regardless of
          the desktop collapsed state. */}
      <p
        className={`mb-1 px-3 text-xs font-medium text-ink-400 ${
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
  badge = 0,
}: {
  to: string;
  icon: ReactNode;
  label: string;
  collapsed: boolean;
  onClick: () => void;
  badge?: number;
}) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      title={collapsed ? (badge > 0 ? `${label} (${badge} new)` : label) : undefined}
      className={({ isActive }) =>
        `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
          collapsed ? "lg:justify-center" : ""
        } ${isActive ? "bg-ink-900 text-white" : "text-ink-600 hover:bg-canvas hover:text-ink-900"}`
      }
    >
      {({ isActive }) => (
        <>
          {icon}
          <span className={collapsed ? "lg:hidden" : ""}>{label}</span>
          {badge > 0 ? (
            <>
              <span
                className={`ml-auto min-w-5 rounded-full px-1.5 py-0.5 text-center text-[0.68rem] leading-none font-semibold tabular-nums ${
                  isActive ? "bg-white text-ink-900" : "bg-ink-900 text-white"
                } ${collapsed ? "lg:hidden" : ""}`}
              >
                {badge > 99 ? "99+" : badge}
              </span>
              {collapsed ? (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-3 hidden h-2 w-2 rounded-full bg-ink-900 ring-2 ring-white lg:block"
                />
              ) : null}
            </>
          ) : null}
        </>
      )}
    </NavLink>
  );
}

// Unread count for the Messages badge — refetched on navigation and
// whenever the Messages page changes something.
function useUnreadMessages(): number {
  const [unread, setUnread] = useState(0);
  const { pathname } = useLocation();

  useEffect(() => {
    let cancelled = false;
    function refresh() {
      contactMessagesApi
        .getContactMessageStats()
        .then((stats) => {
          if (!cancelled) setUnread(stats.unread);
        })
        .catch(() => {});
    }
    refresh();
    window.addEventListener(CONTACT_MESSAGES_CHANGED_EVENT, refresh);
    return () => {
      cancelled = true;
      window.removeEventListener(CONTACT_MESSAGES_CHANGED_EVENT, refresh);
    };
  }, [pathname]);

  return unread;
}

type SidebarProps = {
  isMenuOpen: boolean;
  onClose: () => void;
  isCollapsed: boolean;
};

export function Sidebar({ isMenuOpen, onClose, isCollapsed }: SidebarProps) {
  const { user, logout } = useAuth();
  const isManager = user?.role === "manager";
  const unreadMessages = useUnreadMessages();

  return (
    <>
      {isMenuOpen ? (
        <div
          className="fixed inset-0 z-40 bg-ink-900/30 backdrop-blur-[2px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 shrink-0 flex-col border-r border-ink-100 bg-white text-ink-600 transition-[transform,width] duration-200 lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:translate-x-0 ${
          isMenuOpen ? "translate-x-0" : "-translate-x-full"
        } ${isCollapsed ? "lg:w-20" : "lg:w-64"}`}
      >
        <div
          className={`flex h-20 shrink-0 items-center gap-3 border-b border-ink-100 px-5 ${
            isCollapsed ? "lg:justify-center lg:px-0" : "justify-between"
          }`}
        >
          <div className="min-w-0">
            {isCollapsed ? (
              <span className="hidden h-9 w-9 items-center justify-center rounded-xl bg-ink-900 text-[0.65rem] font-bold tracking-wide text-white lg:flex">
                SLV
              </span>
            ) : null}
            <div className={isCollapsed ? "lg:hidden" : ""}>
              <p className="text-sm leading-tight font-semibold tracking-wide text-ink-900 uppercase">
                {BUSINESS_NAME}
              </p>
              <p className="mt-1 text-xs text-ink-500">Management portal</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-400 hover:bg-canvas hover:text-ink-900 lg:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-5 w-5">
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <nav className="sidebar-scroll flex flex-1 flex-col gap-6 overflow-x-hidden overflow-y-auto px-3 py-5">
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

          <NavGroup label="Inbox" collapsed={isCollapsed}>
            <NavItem
              to={managementRoutes.messages}
              icon={<MessagesIcon />}
              label="Messages"
              collapsed={isCollapsed}
              onClick={onClose}
              badge={unreadMessages}
            />
          </NavGroup>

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

          <NavGroup label="Clients" collapsed={isCollapsed}>
            <NavItem
              to={managementRoutes.appointments}
              icon={<AppointmentsIcon />}
              label="Appointments"
              collapsed={isCollapsed}
              onClick={onClose}
            />
            {isManager ? (
              <>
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
              </>
            ) : null}
          </NavGroup>

          {isManager ? (
            <>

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

        <div className="shrink-0 border-t border-ink-100 p-3">
          <div className={`flex items-center gap-3 rounded-lg px-2 py-2 ${isCollapsed ? "lg:justify-center" : ""}`}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-canvas text-xs font-semibold text-ink-900">
              {initialsOf(user?.name)}
            </span>
            <div className={`min-w-0 flex-1 ${isCollapsed ? "lg:hidden" : ""}`}>
              <p className="truncate text-sm font-medium text-ink-900">{user?.name}</p>
              <p className="text-xs text-ink-500 capitalize">{user?.role}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Log out"
              aria-label="Log out"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-400 transition hover:bg-canvas hover:text-ink-900 ${
                isCollapsed ? "lg:hidden" : ""
              }`}
            >
              <LogoutIcon />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
