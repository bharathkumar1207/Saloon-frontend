import { useEffect, type CSSProperties } from "react";
import { useLocation } from "react-router-dom";

// Scroll-reveal for the public site. Mark an element with `data-reveal`
// (optionally "fade" or "zoom") and it eases in the first time it scrolls
// into view. Stagger siblings with style={revealDelay(index)}.
// Without JS - or with "reduce motion" switched on - everything simply shows.
export function revealDelay(index: number, stepMs = 80): CSSProperties {
  return { "--reveal-delay": `${Math.min(index, 8) * stepMs}ms` } as CSSProperties;
}

export function usePageReveal(): void {
  const { pathname } = useLocation();

  useEffect(() => {
    const root = document.documentElement;
    if (typeof IntersectionObserver === "undefined") return;
    root.classList.add("reveal-ready");

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    const scan = () => {
      document.querySelectorAll("[data-reveal]:not(.is-revealed)").forEach((el) => io.observe(el));
    };
    scan();
    // Content that arrives later (catalog, reviews) gets picked up too.
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);
}
