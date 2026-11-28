import { useState, type FormEvent } from "react";
import * as usersApi from "../../../../apis/users-api";
import { TWO_FACTOR_METHOD_LABELS, type TwoFactorMethod } from "../../../../apis/users-api";
import { ApiError } from "../../../../apis/api-client";
import { useAuth } from "../../auth/auth-context";
import { useToast } from "../../../../shared/components/toast/toast-context";
import { Button } from "../../../../shared/components/button/button";
import { StatusBadge } from "../../../../shared/components/status-badge/status-badge";

const methodOptions: { value: TwoFactorMethod; label: string; description: string }[] = [
  { value: "email", label: "Email", description: "Code sent to your email address" },
  { value: "whatsapp", label: "WhatsApp", description: "Code sent to your mobile on WhatsApp" },
  { value: "both", label: "Both", description: "Same code to email and WhatsApp - use whichever arrives" },
];

// Settings → two-step sign-in: off by default; when on, a one-time code is
// sent after the password at every login. Changes need the current password.
export function TwoStepCard() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [enabled, setEnabled] = useState(user?.two_factor_enabled ?? false);
  const [method, setMethod] = useState<TwoFactorMethod>(user?.two_factor_method ?? "email");
  const [currentPassword, setCurrentPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!user) return null;

  const hasChanges = enabled !== user.two_factor_enabled || (enabled && method !== user.two_factor_method);
  const needsEmail = enabled && method !== "whatsapp" && !user.email;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await usersApi.updateTwoFactor({ enabled, method, currentPassword });
      await refreshUser();
      setCurrentPassword("");
      toast.success(enabled ? "Two-step sign-in is on." : "Two-step sign-in is off.");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Couldn't update two-step sign-in.";
      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-foreground">Two-step sign-in</h2>
          <p className="mt-1 max-w-xl text-sm text-ink-500">
            After your password, we send a one-time code that you enter to finish signing in - so a stolen
            password alone isn't enough.
          </p>
        </div>
        <StatusBadge tone={user.two_factor_enabled ? "good" : "neutral"}>
          {user.two_factor_enabled ? `On · ${TWO_FACTOR_METHOD_LABELS[user.two_factor_method]}` : "Off"}
        </StatusBadge>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-canvas px-4 py-3">
          <span className="text-sm font-medium text-ink-900">Require a code when I sign in</span>
          <input
            type="checkbox"
            role="switch"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
            className="h-5 w-5"
          />
        </label>

        {enabled ? (
          <fieldset>
            <legend className="text-sm font-medium text-foreground">Send my code by</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {methodOptions.map((option) => (
                <label
                  key={option.value}
                  className={`flex cursor-pointer flex-col gap-1 rounded-xl border px-4 py-3 transition ${
                    method === option.value ? "border-ink-900 bg-white" : "border-ink-200 bg-white hover:border-ink-400"
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-ink-900">
                    <input
                      type="radio"
                      name="two-factor-method"
                      value={option.value}
                      checked={method === option.value}
                      onChange={() => setMethod(option.value)}
                    />
                    {option.label}
                  </span>
                  <span className="text-xs text-ink-500">{option.description}</span>
                </label>
              ))}
            </div>
            {needsEmail ? (
              <p className="mt-2 text-sm text-status-warning-fg">
                Add an email address under Your Account first, or choose WhatsApp.
              </p>
            ) : null}
            {method !== "email" ? (
              <p className="mt-2 text-xs text-ink-500">
                WhatsApp codes go to {user.phone}. If WhatsApp isn't connected when you sign in, the code goes to
                your email instead (when you have one).
              </p>
            ) : null}
          </fieldset>
        ) : null}

        {hasChanges ? (
          <label className="text-sm font-medium text-foreground">
            Current password (to confirm)
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="mt-1 w-full border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
            />
          </label>
        ) : null}

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <Button
          type="submit"
          disabled={!hasChanges || needsEmail || isSubmitting}
          className="self-start disabled:opacity-60"
        >
          {isSubmitting ? "Saving…" : "Save two-step sign-in"}
        </Button>
      </form>
    </div>
  );
}
