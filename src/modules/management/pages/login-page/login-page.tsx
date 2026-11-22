import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { managementHomeRoute } from "../../../../setup/routes";
import { useAuth } from "../../auth/auth-context";
import { ApiError } from "../../../../apis/api-client";
import * as usersApi from "../../../../apis/users-api";
import logo from "../../../../assets/logo.png";

const inputClasses =
  "mt-1 w-full border border-ink-200 bg-background px-3 py-2.5 text-sm text-ink-900 outline-none transition focus:border-ink-500 disabled:opacity-60";

function EmailIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-4 w-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 6.5h18v11H3z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m3.5 7 8.5 6.5L20.5 7" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-4 w-4">
      <rect x="5" y="11" width="14" height="9" rx="1.5" />
      <path strokeLinecap="round" d="M8 11V7.5a4 4 0 0 1 8 0V11" />
    </svg>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-4 w-4">
      {open ? (
        <>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
          <circle cx="12" cy="12" r="2.75" />
        </>
      ) : (
        <>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 3.5l17 17" />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.6 5.68A10.6 10.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a13.6 13.6 0 0 1-3.17 4.03M7.36 7.36C4.72 9.03 2.5 12 2.5 12s3.5 6.5 9.5 6.5a9.6 9.6 0 0 0 3.14-.54M9.9 9.9a2.75 2.75 0 0 0 3.89 3.89"
          />
        </>
      )}
    </svg>
  );
}

type Mode = "login" | "forgot-request" | "forgot-confirm" | "force-password-change";

export function LoginPage() {
  const { login, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("login");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Set once login succeeds with initial_login true — the temp password
  // they just typed doubles as "currentPassword" for the change-password
  // call below, and the role decides where to land afterward.
  const [pendingRole, setPendingRole] = useState<"manager" | "employee" | null>(null);
  const [forceNewPassword, setForceNewPassword] = useState("");
  const [forceConfirmPassword, setForceConfirmPassword] = useState("");
  const [forceError, setForceError] = useState<string | null>(null);
  const [isForceSubmitting, setIsForceSubmitting] = useState(false);

  const [resetIdentifier, setResetIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [isResetSubmitting, setIsResetSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const user = await login(identifier, password);
      if (user.initial_login) {
        setPendingRole(user.role);
        setForceError(null);
        setMode("force-password-change");
        return;
      }
      navigate(managementHomeRoute(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleForcePasswordChange(event: FormEvent) {
    event.preventDefault();
    setForceError(null);

    if (forceNewPassword !== forceConfirmPassword) {
      setForceError("New password and confirmation don't match.");
      return;
    }

    setIsForceSubmitting(true);
    try {
      await usersApi.changePassword(password, forceNewPassword);
      await refreshUser();
      navigate(managementHomeRoute(pendingRole!), { replace: true });
    } catch (err) {
      setForceError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setIsForceSubmitting(false);
    }
  }

  function openForgotPassword() {
    setMode("forgot-request");
    setResetIdentifier(identifier);
    setResetError(null);
    setResetMessage(null);
  }

  function backToLogin() {
    setMode("login");
    setResetError(null);
    setResetMessage(null);
    setOtp("");
    setNewPassword("");
  }

  async function handleRequestReset(event: FormEvent) {
    event.preventDefault();
    setResetError(null);
    setIsResetSubmitting(true);
    try {
      await usersApi.requestPasswordReset(resetIdentifier);
      setResetMessage("If that account has an email on file, a reset code has been sent to it.");
      setMode("forgot-confirm");
    } catch (err) {
      setResetError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setIsResetSubmitting(false);
    }
  }

  async function handleConfirmReset(event: FormEvent) {
    event.preventDefault();
    setResetError(null);
    setIsResetSubmitting(true);
    try {
      await usersApi.confirmPasswordReset(resetIdentifier, otp, newPassword);
      setResetMessage("Password reset. You can sign in with your new password now.");
      setMode("login");
      setIdentifier(resetIdentifier);
      setPassword("");
      setOtp("");
      setNewPassword("");
    } catch (err) {
      setResetError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setIsResetSubmitting(false);
    }
  }

  return (
    <div className="admin-portal flex min-h-screen items-center justify-center bg-ink-50 px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <img src={logo} alt="Vismaya" className="h-28 w-auto" />
          <h1 className="mt-4 text-lg font-semibold tracking-wide text-ink-900 uppercase">
            Management Portal
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            {mode === "login"
              ? "Sign in to continue"
              : mode === "force-password-change"
                ? "Choose a new password to continue"
                : "Reset your password"}
          </p>
        </div>

        <div className="mt-8 border border-ink-200 bg-background p-8 shadow-sm">
          {mode === "force-password-change" ? (
            <form onSubmit={handleForcePasswordChange} className="flex flex-col gap-4">
              <p className="text-sm text-ink-500">
                Your password was set by an admin. Choose a new one to continue.
              </p>
              <div>
                <label htmlFor="force-new-password" className="text-sm font-medium text-foreground">
                  New Password
                </label>
                <input
                  id="force-new-password"
                  type="password"
                  required
                  autoFocus
                  autoComplete="new-password"
                  disabled={isForceSubmitting}
                  value={forceNewPassword}
                  onChange={(event) => setForceNewPassword(event.target.value)}
                  className={inputClasses}
                />
              </div>
              <div>
                <label htmlFor="force-confirm-password" className="text-sm font-medium text-foreground">
                  Confirm New Password
                </label>
                <input
                  id="force-confirm-password"
                  type="password"
                  required
                  autoComplete="new-password"
                  disabled={isForceSubmitting}
                  value={forceConfirmPassword}
                  onChange={(event) => setForceConfirmPassword(event.target.value)}
                  className={inputClasses}
                />
              </div>

              {forceError ? <p className="text-sm text-red-600">{forceError}</p> : null}

              <button
                type="submit"
                disabled={isForceSubmitting}
                className="mt-2 w-full bg-ink-900 px-4 py-2.5 text-sm font-semibold tracking-wide text-background uppercase transition hover:bg-ink-700 disabled:opacity-60"
              >
                {isForceSubmitting ? "Saving…" : "Set Password & Continue"}
              </button>
            </form>
          ) : mode === "login" ? (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label htmlFor="login-identifier" className="text-sm font-medium text-foreground">
                  Login ID
                </label>
                <div className="relative mt-1">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">
                    <EmailIcon />
                  </span>
                  <input
                    id="login-identifier"
                    type="text"
                    required
                    autoFocus
                    autoComplete="username"
                    placeholder="Mobile, email, or username"
                    disabled={isSubmitting}
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    className={`${inputClasses} pl-9`}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="login-password" className="text-sm font-medium text-foreground">
                  Password
                </label>
                <div className="relative mt-1">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">
                    <LockIcon />
                  </span>
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    disabled={isSubmitting}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className={`${inputClasses} pr-9 pl-9`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((show) => !show)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-3 flex items-center text-muted hover:text-foreground"
                  >
                    <EyeIcon open={showPassword} />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={openForgotPassword}
                className="self-end text-xs font-medium text-ink-500 hover:text-ink-900 hover:underline"
              >
                Forgot password?
              </button>

              {error ? <p className="text-sm text-red-600">{error}</p> : null}

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 w-full bg-ink-900 px-4 py-2.5 text-sm font-semibold tracking-wide text-background uppercase transition hover:bg-ink-700 disabled:opacity-60"
              >
                {isSubmitting ? "Signing in…" : "Sign In"}
              </button>
            </form>
          ) : mode === "forgot-request" ? (
            <form onSubmit={handleRequestReset} className="flex flex-col gap-4">
              <p className="text-sm text-ink-500">
                Enter your registered email or mobile number. We'll email you a reset code
                (SMS/WhatsApp reset isn't available yet).
              </p>
              <div>
                <label htmlFor="reset-identifier" className="text-sm font-medium text-foreground">
                  Email or Mobile
                </label>
                <input
                  id="reset-identifier"
                  type="text"
                  required
                  autoFocus
                  disabled={isResetSubmitting}
                  value={resetIdentifier}
                  onChange={(event) => setResetIdentifier(event.target.value)}
                  className={inputClasses}
                />
              </div>

              {resetError ? <p className="text-sm text-red-600">{resetError}</p> : null}

              <button
                type="submit"
                disabled={isResetSubmitting}
                className="mt-2 w-full bg-ink-900 px-4 py-2.5 text-sm font-semibold tracking-wide text-background uppercase transition hover:bg-ink-700 disabled:opacity-60"
              >
                {isResetSubmitting ? "Sending…" : "Send Reset Code"}
              </button>
              <button
                type="button"
                onClick={backToLogin}
                className="text-xs font-medium text-ink-500 hover:text-ink-900 hover:underline"
              >
                Back to sign in
              </button>
            </form>
          ) : (
            <form onSubmit={handleConfirmReset} className="flex flex-col gap-4">
              {resetMessage ? <p className="text-sm text-ink-700">{resetMessage}</p> : null}
              <div>
                <label htmlFor="reset-otp" className="text-sm font-medium text-foreground">
                  Reset Code
                </label>
                <input
                  id="reset-otp"
                  type="text"
                  inputMode="numeric"
                  required
                  autoFocus
                  maxLength={6}
                  disabled={isResetSubmitting}
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
                  className={inputClasses}
                />
              </div>
              <div>
                <label htmlFor="reset-new-password" className="text-sm font-medium text-foreground">
                  New Password
                </label>
                <input
                  id="reset-new-password"
                  type="password"
                  required
                  disabled={isResetSubmitting}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className={inputClasses}
                />
              </div>

              {resetError ? <p className="text-sm text-red-600">{resetError}</p> : null}

              <button
                type="submit"
                disabled={isResetSubmitting}
                className="mt-2 w-full bg-ink-900 px-4 py-2.5 text-sm font-semibold tracking-wide text-background uppercase transition hover:bg-ink-700 disabled:opacity-60"
              >
                {isResetSubmitting ? "Resetting…" : "Reset Password"}
              </button>
              <button
                type="button"
                onClick={backToLogin}
                className="text-xs font-medium text-ink-500 hover:text-ink-900 hover:underline"
              >
                Back to sign in
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
