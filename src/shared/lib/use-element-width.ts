import { useEffect, useState, type RefObject } from "react";

// Tracks an element's rendered width so SVG charts can lay out in real pixels
// (crisp text at every screen size) instead of scaling a fixed viewBox.
export function useElementWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return width;
}
