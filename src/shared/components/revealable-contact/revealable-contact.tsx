import { useState, type MouseEvent } from "react";
import { EyeIcon } from "../icons/icons";
import { useToast } from "../toast/toast-context";

// Shows masked phone/email with a View button. View asks the server for the
// real values (the server records who looked); Hide masks them again.
export function RevealableContact({
  phone,
  email,
  onReveal,
  separator = " · ",
  className = "",
}: {
  phone: string | null;
  email?: string | null;
  onReveal: () => Promise<{ phone: string | null; email: string | null }>;
  separator?: string;
  className?: string;
}) {
  const toast = useToast();
  const [revealed, setRevealed] = useState<{ phone: string | null; email: string | null } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!phone && !email) return null;

  async function toggle(event: MouseEvent) {
    // Also used inside clickable cards/links.
    event.preventDefault();
    event.stopPropagation();
    if (revealed) {
      setRevealed(null);
      return;
    }
    setIsLoading(true);
    try {
      setRevealed(await onReveal());
    } catch {
      toast.error("Couldn't load contact details.");
    } finally {
      setIsLoading(false);
    }
  }

  const shownPhone = revealed ? revealed.phone : phone;
  const shownEmail = revealed ? revealed.email : email;

  return (
    <span className={`inline-flex flex-wrap items-center gap-x-2 gap-y-1 ${className}`}>
      <span className="tabular-nums">
        {[shownPhone, shownEmail].filter(Boolean).join(separator)}
      </span>
      <button
        type="button"
        onClick={toggle}
        disabled={isLoading}
        title={revealed ? "Hide contact details" : "View contact details"}
        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium text-ink-600 ring-1 ring-ink-200 transition hover:text-ink-900 hover:ring-ink-900 disabled:opacity-60"
      >
        <EyeIcon className="h-3.5 w-3.5" />
        {revealed ? "Hide" : "View"}
      </button>
    </span>
  );
}
