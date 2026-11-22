import type { ButtonHTMLAttributes } from "react";
import { Link, type LinkProps } from "react-router-dom";

type Variant = "primary" | "secondary";

// secondary is a black-border outline style — used for a visible but
// lower-emphasis action next to a primary call-to-action.
function variantClasses(variant: Variant): string {
  return variant === "primary"
    ? "bg-primary text-surface hover:bg-primary-600"
    : "bg-surface text-foreground border border-foreground hover:bg-background";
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
