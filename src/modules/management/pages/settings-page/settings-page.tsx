import { useState, type FormEvent } from "react";
import * as usersApi from "../../../../apis/users-api";
import { ApiError } from "../../../../apis/api-client";
import { useAuth } from "../../auth/auth-context";
import { useToast } from "../../../../shared/components/toast/toast-context";
import { Button } from "../../../../shared/components/button/button";
import { TwoStepCard } from "./two-step-card";
import { initialsOf } from "../../../../shared/lib/initials";
import { LockIcon, PortalUsersIcon, ShieldCheckIcon } from "../../../../shared/components/icons/icons";

type SettingsTab = "profile" | "password" | "two-step";

const tabs: { value: SettingsTab; label: string; short: string; description: string; icon: typeof LockIcon }[] = [
  { value: "profile", label: "Profile", short: "Profile", description: "Name, mobile and email", icon: PortalUsersIcon },
  { value: "password", label: "Password", short: "Password", description: "Change your password", icon: LockIcon },
  { value: "two-step", label: "Two-step sign-in", short: "2-step", description: "Extra code at login", icon: ShieldCheckIcon },
];

const inputClasses =
  "mt-1 w-full border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  // Someone whose password was set by an admin lands straight on Password.
  const [tab, setTab] = useState<SettingsTab>(user?.initial_login ? "password" : "profile");

  const [profileName, setProfileName] = useState(user?.name ?? "");
  const [profilePhone, setProfilePhone] = useState(user?.phone ?? "");
  const [profileEmail, setProfileEmail] = useState(user?.email ?? "");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isProfileSubmitting, setIsProfileSubmitting] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleProfileSubmit(event: FormEvent) {
    event.preventDefault();
    setProfileError(null);

    if (!profileName.trim() || !profilePhone.trim()) {
      setProfileError("Name and mobile are required.");
      return;
    }

    setIsProfileSubmitting(true);
    try {
      await usersApi.updateProfile({
        name: profileName.trim(),
        phone: profilePhone.trim(),
        email: profileEmail.trim() || null,
      });
      toast.success("Profile updated.");
      await refreshUser();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to update profile.";
      setProfileError(message);
      toast.error(message);
    } finally {
      setIsProfileSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(false);

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation don't match.");
      return;
    }

    setIsSubmitting(true);
    try {
      await usersApi.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess(true);
      toast.success("Password updated successfully.");
      refreshUser().catch(() => {});
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to change password.";
      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  const activeTab = tabs.find((entry) => entry.value === tab) ?? tabs[0];

  return (
    <div>
      <h1 className="text-2xl font-semibold text-foreground">Settings</h1>
      <p className="mt-1 text-sm text-muted">Manage your account and how you sign in.</p>

      {user?.initial_login ? (
        <div className="mt-4 rounded-xl bg-status-warning-bg px-4 py-3 text-sm text-status-warning-fg">
          Your password was set by an admin. Please choose a new password to continue.
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:items-start">
        <div
          role="tablist"
          aria-label="Settings sections"
          className="grid grid-cols-3 gap-1 border border-border bg-surface p-1.5 lg:flex lg:flex-col"
        >
          {tabs.map((entry) => {
            const isActive = entry.value === tab;
            const Icon = entry.icon;
            return (
              <button
                key={entry.value}
                type="button"
                role="tab"
                id={`settings-tab-${entry.value}`}
                aria-selected={isActive}
                aria-controls="settings-panel"
                onClick={() => setTab(entry.value)}
                className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-left transition sm:gap-3 lg:justify-start lg:px-3 lg:py-3 ${
                  isActive ? "bg-ink-900 text-white" : "text-ink-600 hover:bg-canvas hover:text-ink-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium whitespace-nowrap">
                    <span className="lg:hidden">{entry.short}</span>
                    <span className="hidden lg:inline">{entry.label}</span>
                  </span>
                  <span
                    className={`hidden text-xs lg:block ${isActive ? "text-silver-300" : "text-ink-400"}`}
                  >
                    {entry.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id="settings-panel"
          aria-labelledby={`settings-tab-${activeTab.value}`}
          className="max-w-3xl"
        >
          {tab === "profile" ? (
            <div className="border border-border bg-surface p-5 sm:p-6">
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink-900 text-sm font-semibold text-white">
                  {initialsOf(user?.name)}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate font-semibold text-foreground">{user?.name}</h2>
                  <p className="text-sm text-muted">
                    @{user?.username} · <span className="capitalize">{user?.role}</span>
                  </p>
                </div>
              </div>
              <form onSubmit={handleProfileSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-foreground">
                  Name
                  <input
                    value={profileName}
                    onChange={(event) => setProfileName(event.target.value)}
                    className={inputClasses}
                  />
                </label>
                <label className="text-sm font-medium text-foreground">
                  Mobile
                  <input
                    value={profilePhone}
                    onChange={(event) => setProfilePhone(event.target.value)}
                    className={inputClasses}
                  />
                </label>
                <label className="text-sm font-medium text-foreground sm:col-span-2">
                  Email (optional)
                  <input
                    type="email"
                    value={profileEmail}
                    onChange={(event) => setProfileEmail(event.target.value)}
                    className={inputClasses}
                  />
                </label>

                {profileError ? <p className="text-sm text-red-600 sm:col-span-2">{profileError}</p> : null}

                <div className="sm:col-span-2">
                  <Button type="submit" disabled={isProfileSubmitting} className="disabled:opacity-60">
                    {isProfileSubmitting ? "Saving…" : "Save Profile"}
                  </Button>
                </div>
              </form>
            </div>
          ) : tab === "password" ? (
            <div className="border border-border bg-surface p-5 sm:p-6">
              <h2 className="font-semibold text-foreground">Change password</h2>
              <p className="mt-1 text-sm text-muted">Use a password you don't use anywhere else.</p>
              <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-foreground sm:col-span-2">
                  Current Password
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    className={inputClasses}
                  />
                </label>
                <label className="text-sm font-medium text-foreground">
                  New Password
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    className={inputClasses}
                  />
                </label>
                <label className="text-sm font-medium text-foreground">
                  Confirm New Password
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    className={inputClasses}
                  />
                </label>

                {error ? <p className="text-sm text-red-600 sm:col-span-2">{error}</p> : null}
                {success ? (
                  <p className="text-sm text-status-good-fg sm:col-span-2">Password updated successfully.</p>
                ) : null}

                <div className="sm:col-span-2">
                  <Button type="submit" disabled={isSubmitting} className="disabled:opacity-60">
                    {isSubmitting ? "Saving…" : "Update Password"}
                  </Button>
                </div>
              </form>
            </div>
          ) : (
            <TwoStepCard />
          )}
        </div>
      </div>
    </div>
  );
}
