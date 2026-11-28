import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";
import { Link, type LinkProps } from "react-router-dom";

// Strictly black/white — the brand keeps gold for headings and accents only.
// - primary / secondary: the original solid-black and black-outline pair.
// - outline: black outline that fills black on hover (light backgrounds).
// - inverse / outline-inverse: the same pair for dark backgrounds.
type Variant = "primary" | "secondary" | "outline" | "inverse" | "outline-inverse";

function variantClasses(variant: Variant): string {
  switch (variant) {
    case "primary":
      return "bg-primary text-surface hover:bg-primary-600";
    case "secondary":
      return "bg-surface text-foreground border border-foreground hover:bg-background";
    case "outline":
      return "border border-ink-900 bg-transparent text-ink-900 hover:bg-ink-900 hover:text-white";
    case "inverse":
      return "bg-white text-ink-900 hover:bg-silver-200";
    case "outline-inverse":
      return "border border-white/50 bg-transparent text-white hover:border-white hover:bg-white hover:text-ink-900";
  }
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
};

export function Button({ variant = "primary", className = "", ...props }: ButtonProps) {
  return <button className={`btn-premium ${variantClasses(variant)} ${className}`} {...props} />;
}

// Same visual variants as Button, but for internal navigation (react-router
// Link) rather than an action — e.g. a secondary CTA next to a primary one.
type ButtonLinkProps = LinkProps & {
  variant?: Variant;
};

export function ButtonLink({ variant = "primary", className = "", ...props }: ButtonLinkProps) {
  return <Link className={`btn-premium ${variantClasses(variant)} ${className}`} {...props} />;
}

// For external targets (tel:, WhatsApp, mailto:) that must stay a plain <a>.
type ButtonAnchorProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: Variant;
};

export function ButtonAnchor({ variant = "primary", className = "", ...props }: ButtonAnchorProps) {
  return <a className={`btn-premium ${variantClasses(variant)} ${className}`} {...props} />;
}
