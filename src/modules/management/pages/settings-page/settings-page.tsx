import { useState, type FormEvent } from "react";
import * as usersApi from "../../../../apis/users-api";
import { ApiError } from "../../../../apis/api-client";
import { useAuth } from "../../auth/auth-context";
import { useToast } from "../../../../shared/components/toast/toast-context";
import { Button } from "../../../../shared/components/button/button";

const inputClasses =
  "mt-1 w-full border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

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

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-semibold text-foreground">Settings</h1>

      {user?.initial_login ? (
        <div className="mt-4 border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Your password was set by an admin. Please choose a new password to continue.
        </div>
      ) : null}

      <div className="mt-6 border border-border bg-surface p-5">
        <h2 className="font-semibold text-foreground">Your Account</h2>
        <p className="mt-1 text-sm text-muted">
          @{user?.username} · <span className="capitalize">{user?.role}</span>
        </p>
        <form onSubmit={handleProfileSubmit} className="mt-4 flex flex-col gap-3">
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
          <label className="text-sm font-medium text-foreground">
            Email (optional)
            <input
              type="email"
              value={profileEmail}
              onChange={(event) => setProfileEmail(event.target.value)}
              className={inputClasses}
            />
          </label>

          {profileError ? <p className="text-sm text-red-600">{profileError}</p> : null}

          <Button type="submit" disabled={isProfileSubmitting} className="self-start disabled:opacity-60">
            {isProfileSubmitting ? "Saving…" : "Save Profile"}
          </Button>
        </form>
      </div>

      <div className="mt-6 border border-border bg-surface p-5">
        <h2 className="font-semibold text-foreground">Change Password</h2>
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          <label className="text-sm font-medium text-foreground">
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

          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          {success ? <p className="text-sm text-green-700">Password updated successfully.</p> : null}

          <Button type="submit" disabled={isSubmitting} className="disabled:opacity-60">
            {isSubmitting ? "Saving…" : "Update Password"}
          </Button>
        </form>
      </div>
    </div>
  );
}
