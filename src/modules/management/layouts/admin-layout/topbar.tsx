import { useAuth } from "../../auth/auth-context";
import { initialsOf } from "../../../../shared/lib/initials";
import { APP_TIME_ZONE } from "../../../../shared/lib/time-zone";
import logo from "../../../../assets/logo-portal-light.png";
import { LogoutIcon } from "../../../../shared/components/icons/icons";

function MenuIcon() {
  // Two staggered lines — lighter than the classic three-bar hamburger.
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-5 w-5">
      <path strokeLinecap="round" d="M4 9h16M4 15h10" />
    </svg>
  );
}

function CollapseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="m13 7-5 5 5 5M18 7l-5 5 5 5" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="h-4 w-4">
      <rect x="3.5" y="5" width="17" height="15.5" rx="1.5" />
      <path strokeLinecap="round" d="M3.5 9.5h17M8 3v4M16 3v4" />
    </svg>
  );
}

type TopbarProps = {
  onOpenMenu: () => void;
  onToggleCollapsed: () => void;
};

const iconButtonClasses =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-700 transition";

export function Topbar({ onOpenMenu, onToggleCollapsed }: TopbarProps) {
  const { user, logout } = useAuth();
  const today = new Date().toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: APP_TIME_ZONE,
  });

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between gap-3 border-b border-ink-100 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" onClick={onOpenMenu} aria-label="Open menu" className={`${iconButtonClasses} bg-canvas hover:bg-ink-900 hover:text-white lg:hidden`}>
          <MenuIcon />
        </button>
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label="Toggle sidebar"
          className={`${iconButtonClasses} hidden bg-canvas hover:bg-ink-900 hover:text-white lg:flex`}
        >
          <CollapseIcon />
        </button>

        <img src={logo} alt="Vismaya Unisex Salon" className="h-12 w-auto shrink-0 sm:h-[3.75rem]" />
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <span className="hidden items-center gap-2 rounded-xl border border-ink-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 md:flex">
          <CalendarIcon />
          {today}
        </span>
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-900 text-xs font-semibold text-white">
            {initialsOf(user?.name)}
          </span>
          <div className="hidden text-left sm:block">
            <p className="text-sm leading-tight font-medium text-ink-900">{user?.name}</p>
            <p className="text-xs text-ink-500 capitalize">{user?.role}</p>
          </div>
        </div>
        <button type="button" onClick={logout} aria-label="Log out" title="Log out" className={`${iconButtonClasses} bg-white ring-1 ring-ink-200 hover:ring-ink-900`}>
          <LogoutIcon className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
