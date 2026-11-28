import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { websiteRoutes } from "../../../../setup/routes";
import logo from "../../../../assets/logo.png";
import { ButtonLink } from "../../../../shared/components/button/button";
import { containerClasses } from "../../components/section/section";

const navLinks = [
  { label: "Home", to: websiteRoutes.home },
  { label: "Services", to: websiteRoutes.services },
  { label: "Gallery", to: websiteRoutes.gallery },
  { label: "About", to: websiteRoutes.about },
  { label: "Contact", to: websiteRoutes.contact },
];

// Height is fixed (h-16 / sm:h-20) rather than content-driven because the
// Services page's sticky category bar pins itself directly underneath it.
export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setIsScrolled(window.scrollY > 8);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-300 ${
        isScrolled || isMenuOpen ? "glass-navbar border-border" : "border-transparent bg-white"
      }`}
    >
      <nav className={`${containerClasses} flex h-16 items-center justify-between gap-3 sm:h-20`}>
        <Link to={websiteRoutes.home} onClick={() => setIsMenuOpen(false)} className="flex min-w-0 items-center gap-3">
          <img src={logo} alt="Vismaya" className="h-9 w-auto shrink-0 sm:h-12" />
          <div className="hidden min-w-0 sm:block">
            <span className="font-display block text-xl leading-none font-bold tracking-tight text-ink-900">
              Vismaya
            </span>
            <span className="mt-1 block text-xs text-ink-500">Unisex Salon</span>
          </div>
        </Link>

        <div className="hidden items-center gap-1 rounded-full border border-ink-100 bg-white p-1 text-sm font-medium lg:flex">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === websiteRoutes.home}
              className={({ isActive }) =>
                `rounded-full px-4 py-2 transition ${
                  isActive ? "bg-ink-900 text-white" : "text-ink-500 hover:bg-canvas hover:text-ink-900"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <ButtonLink
            to={websiteRoutes.booking}
            variant="primary"
            onClick={() => setIsMenuOpen(false)}
            className="px-4 py-2.5 text-xs sm:px-6 sm:text-sm"
          >
            Book now
          </ButtonLink>
          <button
            type="button"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((open) => !open)}
            className="flex h-10 w-10 shrink-0 items-center justify-center text-foreground lg:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-6 w-6">
              {isMenuOpen ? (
                <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>
      </nav>

      {isMenuOpen ? (
        <div className="border-t border-border bg-white lg:hidden">
          <div className={`${containerClasses} flex flex-col py-2`}>
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === websiteRoutes.home}
                onClick={() => setIsMenuOpen(false)}
                className={({ isActive }) =>
                  `border-b border-ink-100 py-3.5 text-base font-medium last:border-b-0 ${
                    isActive ? "text-ink-900" : "text-ink-500"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>
        </div>
      ) : null}
    </header>
  );
}
