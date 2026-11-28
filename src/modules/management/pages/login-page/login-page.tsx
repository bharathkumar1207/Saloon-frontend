import { BRAND_NAME, COMPANY_LINE } from "../../../../setup/site-config";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { managementHomeRoute } from "../../../../setup/routes";
import { useAuth } from "../../auth/auth-context";
import { ApiError } from "../../../../apis/api-client";
import * as usersApi from "../../../../apis/users-api";
import logoLight from "../../../../assets/logo-portal-light.png";
import { LoginShowcase } from "./login-showcase";
import { SIGNED_OUT_REASON_KEY } from "../../auth/idle-session-guard";

const inputClasses =
  "mt-1.5 h-12 w-full rounded-xl border border-ink-200 bg-white px-4 text-[0.95rem] text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-ink-900 focus:ring-4 focus:ring-ink-900/5 disabled:opacity-60";

const primaryButtonClasses =
  "mt-2 flex h-12 w-full items-center justify-center rounded-xl bg-ink-900 px-4 text-sm font-semibold text-white transition hover:bg-ink-700 disabled:opacity-60";

function EmailIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      className="h-4 w-4"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 6.5h18v11H3z" />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m3.5 7 8.5 6.5L20.5 7"
      />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      className="h-4 w-4"
    >
      <rect x="5" y="11" width="14" height="9" rx="1.5" />
      <path strokeLinecap="round" d="M8 11V7.5a4 4 0 0 1 8 0V11" />
    </svg>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      className="h-4 w-4"
    >
      {open ? (
        <>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"
          />
          <circle cx="12" cy="12" r="2.75" />
        </>
      ) : (
        <>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3.5 3.5l17 17"
          />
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

type Mode =
  | "login"
  | "two-factor"
  | "forgot-request"
  | "forgot-confirm"
  | "force-password-change";

const RESEND_COOLDOWN_SECONDS = 30;

function channelLabel(channels: ("email" | "whatsapp")[]): string {
  if (channels.length > 1) return "email and WhatsApp";
  return channels[0] === "whatsapp" ? "WhatsApp" : "email";
}

export function LoginPage() {
  const { login, verifyLoginCode, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("login");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Set by the idle sign-out, shown once on the next visit to this page.
  const [signedOutNotice] = useState<string | null>(() => {
    try {
      const notice = sessionStorage.getItem(SIGNED_OUT_REASON_KEY);
      sessionStorage.removeItem(SIGNED_OUT_REASON_KEY);
      return notice;
    } catch {
      return null;
    }
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Set once login succeeds with initial_login true — the temp password
  // they just typed doubles as "currentPassword" for the change-password
  // call below, and the role decides where to land afterward.
  const [pendingRole, setPendingRole] = useState<"manager" | "employee" | null>(
    null,
  );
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

  const [challenge, setChallenge] =
    useState<usersApi.TwoFactorChallenge | null>(null);
  const [loginCode, setLoginCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [codeNotice, setCodeNotice] = useState<string | null>(null);
  const [isCodeSubmitting, setIsCodeSubmitting] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = window.setTimeout(
      () => setResendIn((seconds) => seconds - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  function finishSignIn(user: usersApi.SafeUser) {
    if (user.initial_login) {
      setPendingRole(user.role);
      setForceError(null);
      setMode("force-password-change");
      return;
    }
    navigate(managementHomeRoute(user.role), { replace: true });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const step = await login(identifier, password);
      if (step.kind === "code-required") {
        setChallenge(step.challenge);
        setLoginCode("");
        setCodeError(null);
        setCodeNotice(null);
        setResendIn(RESEND_COOLDOWN_SECONDS);
        setMode("two-factor");
        return;
      }
      finishSignIn(step.user);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleVerifyCode(event: FormEvent) {
    event.preventDefault();
    if (!challenge) return;
    setCodeError(null);
    setIsCodeSubmitting(true);
    try {
      const user = await verifyLoginCode(
        challenge.challengeToken,
        loginCode.trim(),
      );
      finishSignIn(user);
    } catch (err) {
      setCodeError(
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Try again.",
      );
    } finally {
      setIsCodeSubmitting(false);
    }
  }

  async function handleResendCode() {
    if (!challenge || resendIn > 0) return;
    setCodeError(null);
    setCodeNotice(null);
    try {
      const delivery = await usersApi.resendLoginCode(challenge.challengeToken);
      setChallenge({ ...challenge, ...delivery });
      setLoginCode("");
      setCodeNotice("A new code is on its way.");
      setResendIn(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setCodeError(
        err instanceof ApiError ? err.message : "Couldn't resend the code.",
      );
    }
  }

  function cancelTwoFactor() {
    setChallenge(null);
    setLoginCode("");
    setPassword("");
    setMode("login");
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
      setForceError(
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Try again.",
      );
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
      setResetMessage(
        "If that account has an email on file, a reset code has been sent to it.",
      );
      setMode("forgot-confirm");
    } catch (err) {
      setResetError(
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Try again.",
      );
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
      setResetMessage(
        "Password reset. You can sign in with your new password now.",
      );
      setMode("login");
      setIdentifier(resetIdentifier);
      setPassword("");
      setOtp("");
      setNewPassword("");
    } catch (err) {
      setResetError(
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Try again.",
      );
    } finally {
      setIsResetSubmitting(false);
    }
  }

  return (
    <div className="admin-portal grid min-h-screen bg-white lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <LoginShowcase />

      <main className="flex min-h-screen flex-col px-6 py-8 sm:px-10 lg:px-14 xl:px-20">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
          <img
            src={logoLight}
            alt="Vismaya Unisex Salon"
            className="h-24 w-auto self-center sm:h-28 lg:self-start xl:h-32"
          />

          <div className="mt-10 text-center lg:text-left">
            <h1 className="text-3xl font-semibold tracking-tight text-ink-900">
              {mode === "login"
                ? "Welcome back"
                : mode === "two-factor"
                  ? "Check your code"
                  : mode === "force-password-change"
                    ? "Set a new password"
                    : "Reset your password"}
            </h1>
            <p className="mt-2 text-[0.95rem] text-ink-500">
              {mode === "login"
                ? "Sign in to the Vismaya management portal."
                : mode === "two-factor"
                  ? "One more step to keep your account safe."
                  : mode === "force-password-change"
                    ? "Choose a new password to continue."
                    : "We'll help you get back in."}
            </p>
          </div>

          <div className="mt-8">
            {mode === "login" && signedOutNotice ? (
              <p className="mb-5 rounded-xl bg-status-warning-bg px-4 py-3 text-sm text-status-warning-fg">
                {signedOutNotice}
              </p>
            ) : null}
            {mode === "force-password-change" ? (
              <form
                onSubmit={handleForcePasswordChange}
                className="flex flex-col gap-4"
              >
                <p className="text-sm text-ink-500">
                  Your password was set by an admin. Choose a new one to
                  continue.
                </p>
                <div>
                  <label
                    htmlFor="force-new-password"
                    className="text-sm font-medium text-ink-800"
                  >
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
                    onChange={(event) =>
                      setForceNewPassword(event.target.value)
                    }
                    className={inputClasses}
                  />
                </div>
                <div>
                  <label
                    htmlFor="force-confirm-password"
                    className="text-sm font-medium text-ink-800"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="force-confirm-password"
                    type="password"
                    required
                    autoComplete="new-password"
                    disabled={isForceSubmitting}
                    value={forceConfirmPassword}
                    onChange={(event) =>
                      setForceConfirmPassword(event.target.value)
                    }
                    className={inputClasses}
                  />
                </div>

                {forceError ? (
                  <p className="text-sm text-red-600">{forceError}</p>
                ) : null}

                <button
                  type="submit"
                  disabled={isForceSubmitting}
                  className={primaryButtonClasses}
                >
                  {isForceSubmitting ? "Saving…" : "Set Password & Continue"}
                </button>
              </form>
            ) : mode === "login" ? (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="login-identifier"
                    className="text-sm font-medium text-ink-800"
                  >
                    Login ID
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute bottom-0 left-4 flex h-12 items-center text-ink-400">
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
                      className={`${inputClasses} pl-11`}
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="login-password"
                    className="text-sm font-medium text-ink-800"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute bottom-0 left-4 flex h-12 items-center text-ink-400">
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
                      className={`${inputClasses} pr-11 pl-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((show) => !show)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-4 bottom-0 flex h-12 items-center text-ink-400 hover:text-ink-900"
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
                  className={primaryButtonClasses}
                >
                  {isSubmitting ? "Signing in…" : "Sign In"}
                </button>
              </form>
            ) : mode === "two-factor" && challenge ? (
              <form onSubmit={handleVerifyCode} className="flex flex-col gap-4">
                <p className="text-sm text-ink-500">
                  We sent a 6-digit code by {channelLabel(challenge.channels)}{" "}
                  to{" "}
                  <span className="font-medium text-ink-900">
                    {challenge.destinations.join(" and ")}
                  </span>
                  . Enter it below to finish signing in.
                </p>
                <div>
                  <label
                    htmlFor="login-code"
                    className="text-sm font-medium text-ink-800"
                  >
                    Sign-in code
                  </label>
                  <input
                    id="login-code"
                    required
                    autoFocus
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={loginCode}
                    onChange={(event) =>
                      setLoginCode(event.target.value.replace(/\D/g, ""))
                    }
                    className="mt-1.5 h-14 w-full rounded-xl border border-ink-200 bg-white px-3 text-center text-2xl font-semibold tracking-[0.5em] text-ink-900 outline-none focus:border-ink-900 focus:ring-4 focus:ring-ink-900/5"
                    placeholder="••••••"
                  />
                </div>

                {codeError ? (
                  <p className="text-sm text-red-600">{codeError}</p>
                ) : null}
                {codeNotice ? (
                  <p className="text-sm text-ink-600">{codeNotice}</p>
                ) : null}

                <button
                  type="submit"
                  disabled={isCodeSubmitting || loginCode.length !== 6}
                  className={primaryButtonClasses}
                >
                  {isCodeSubmitting ? "Verifying…" : "Verify and sign in"}
                </button>
                <div className="flex items-center justify-between text-xs font-medium">
                  <button
                    type="button"
                    onClick={cancelTwoFactor}
                    className="text-ink-500 hover:text-ink-900 hover:underline"
                  >
                    Back to sign in
                  </button>
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={resendIn > 0}
                    className="text-ink-900 hover:underline disabled:text-ink-400 disabled:no-underline"
                  >
                    {resendIn > 0
                      ? `Resend code in ${resendIn}s`
                      : "Resend code"}
                  </button>
                </div>
              </form>
            ) : mode === "forgot-request" ? (
              <form
                onSubmit={handleRequestReset}
                className="flex flex-col gap-4"
              >
                <p className="text-sm text-ink-500">
                  Enter your registered email or mobile number. We'll email you
                  a reset code (SMS/WhatsApp reset isn't available yet).
                </p>
                <div>
                  <label
                    htmlFor="reset-identifier"
                    className="text-sm font-medium text-ink-800"
                  >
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

                {resetError ? (
                  <p className="text-sm text-red-600">{resetError}</p>
                ) : null}

                <button
                  type="submit"
                  disabled={isResetSubmitting}
                  className={primaryButtonClasses}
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
              <form
                onSubmit={handleConfirmReset}
                className="flex flex-col gap-4"
              >
                {resetMessage ? (
                  <p className="text-sm text-ink-700">{resetMessage}</p>
                ) : null}
                <div>
                  <label
                    htmlFor="reset-otp"
                    className="text-sm font-medium text-ink-800"
                  >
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
                    onChange={(event) =>
                      setOtp(event.target.value.replace(/\D/g, ""))
                    }
                    className={inputClasses}
                  />
                </div>
                <div>
                  <label
                    htmlFor="reset-new-password"
                    className="text-sm font-medium text-ink-800"
                  >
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

                {resetError ? (
                  <p className="text-sm text-red-600">{resetError}</p>
                ) : null}

                <button
                  type="submit"
                  disabled={isResetSubmitting}
                  className={primaryButtonClasses}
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

        <p className="mx-auto mt-10 w-full max-w-md text-center text-xs text-ink-400 lg:text-left">
          © {new Date().getFullYear()} {BRAND_NAME} - {COMPANY_LINE}
        </p>
      </main>
    </div>
  );
}
