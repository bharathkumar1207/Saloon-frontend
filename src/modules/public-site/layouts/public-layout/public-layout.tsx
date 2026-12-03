import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Navbar } from "./navbar";
import { Footer } from "./footer";
import { usePageReveal } from "../../../../shared/lib/reveal";

export function PublicLayout() {
  const { pathname, hash } = useLocation();
  usePageReveal();

  // Client-side navigation keeps the previous scroll position by default —
  // start each page at the top unless the link targets a section (#hash).
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col bg-white text-foreground">
      <Navbar />
      {/* Each page fades in on navigation (skipped with reduced motion). */}
      <main key={pathname} className="page-enter flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
