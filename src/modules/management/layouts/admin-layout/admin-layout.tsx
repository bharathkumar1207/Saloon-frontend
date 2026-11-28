import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { IdleSessionGuard } from "../../auth/idle-session-guard";

const COLLAPSE_STORAGE_KEY = "admin-sidebar-collapsed";

function readStoredCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function AdminLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(readStoredCollapsed);
  const location = useLocation();

  function toggleCollapsed() {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COLLAPSE_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Private browsing etc. — collapse state just won't persist.
      }
      return next;
    });
  }

  return (
    <div className="admin-portal flex min-h-screen bg-canvas text-foreground">
      <Sidebar isMenuOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} isCollapsed={isCollapsed} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMenu={() => setIsMenuOpen(true)} onToggleCollapsed={toggleCollapsed} />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div key={location.pathname} className="admin-page-enter mx-auto w-full max-w-[1400px]">
            <Outlet />
          </div>
        </main>
      </div>
      <IdleSessionGuard />
    </div>
  );
}
