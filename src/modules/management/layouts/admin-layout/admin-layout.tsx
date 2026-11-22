import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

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
    <div className="admin-portal flex min-h-screen bg-background text-foreground">
      <Sidebar isMenuOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} isCollapsed={isCollapsed} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMenu={() => setIsMenuOpen(true)} onToggleCollapsed={toggleCollapsed} />
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <div key={location.pathname} className="admin-page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
