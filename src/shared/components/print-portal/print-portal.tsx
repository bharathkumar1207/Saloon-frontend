import type { ReactNode } from "react";
import { createPortal } from "react-dom";

// Renders straight onto document.body instead of wherever this is mounted
// in the React tree. The print CSS (.print-receipt rules in index.css)
// hides #root entirely and shows only this — if the receipt stayed nested
// inside #root, hiding #root for print would hide it too, nesting depth
// doesn't matter once it's a sibling of #root instead of a descendant.
export function PrintPortal({ children }: { children: ReactNode }) {
  return createPortal(children, document.body);
}
