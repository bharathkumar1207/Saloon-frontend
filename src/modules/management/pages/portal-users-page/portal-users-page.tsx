import { RevealableContact } from "../../../../shared/components/revealable-contact/revealable-contact";
import { useEffect, useState, type FormEvent } from "react";
import * as usersApi from "../../../../apis/users-api";
import { ApiError } from "../../../../apis/api-client";
import { isValidPhone, PHONE_ERROR_MESSAGE } from "../../../../shared/lib/phone";
import { isValidUsername, suggestUsername, USERNAME_ERROR_MESSAGE } from "../../../../shared/lib/username";
import { useDebouncedValue } from "../../../../shared/lib/use-debounced-value";
import { StatCard } from "../../../../shared/components/stat-card/stat-card";
import { StatusBadge } from "../../../../shared/components/status-badge/status-badge";
import { Pagination } from "../../../../shared/components/pagination/pagination";
import { Modal } from "../../../../shared/components/modal/modal";
import { useToast } from "../../../../shared/components/toast/toast-context";
import { PortalUsersIcon, PlusIcon, EditIcon } from "../../../../shared/components/icons/icons";

const PAGE_SIZE = 20;

const inputClasses =
  "mt-1 w-full border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

const emptyForm = {
  name: "",
  username: "",
  email: "",
  phone: "",
  password: "",
  role: "employee" as usersApi.UserRole,
};

const emptyEditForm = {
  id: "",
  name: "",
  phone: "",
  email: "",
  newPassword: "",
};

function PasswordField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="text-sm font-medium text-foreground">
      {label}
      <div className="relative mt-1">
        <input
          type={visible ? "text" : "password"}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className="w-full border border-border bg-surface px-3 py-2 pr-16 text-sm text-foreground outline-none focus:border-primary"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute inset-y-0 right-2 text-xs font-medium text-muted hover:text-foreground"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
    </label>
  );
}

export function PortalUsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState<usersApi.SafeUser[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<usersApi.UserStats | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState(emptyEditForm);
  const [editError, setEditError] = useState<string | null>(null);
  const [isEditSubmitting, setIsEditSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [roleFilter, setRoleFilter] = useState<"all" | usersApi.UserRole>("all");
  const [page, setPage] = useState(1);

  function refreshStats() {
    usersApi.getUserStats().then(setStats);
  }

  function refreshList() {
    setIsLoading(true);
    return usersApi
      .listUsersPaged({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined,
        role: roleFilter === "all" ? undefined : roleFilter,
      })
      .then((result) => {
        setUsers(result.items);
        setTotal(result.total);
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    refreshStats();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, roleFilter]);

  useEffect(() => {
    refreshList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, roleFilter]);

  function openAddModal() {
    setForm(emptyForm);
    setUsernameTouched(false);
    setError(null);
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
  }

  function updateName(name: string) {
    setForm((prev) => ({
      ...prev,
      name,
      username: usernameTouched ? prev.username : suggestUsername(name),
    }));
  }

  function updateUsername(username: string) {
    setUsernameTouched(true);
    setForm((prev) => ({ ...prev, username }));
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!form.name.trim() || !form.username.trim() || !form.phone.trim() || !form.password) {
      setError("Name, username, mobile, and password are required.");
      return;
    }
    if (!isValidUsername(form.username)) {
      setError(USERNAME_ERROR_MESSAGE);
      return;
    }
    if (!isValidPhone(form.phone)) {
      setError(PHONE_ERROR_MESSAGE);
      return;
    }

    setIsSubmitting(true);
    try {
      await usersApi.createUser({
        name: form.name.trim(),
        username: form.username.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim(),
        password: form.password,
        role: form.role,
      });
      toast.success(`"${form.name.trim()}" added.`);
      setIsModalOpen(false);
      setForm(emptyForm);
      await refreshList();
      refreshStats();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create account.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function openEditModal(user: usersApi.SafeUser) {
    // The list only has masked contact details - load the real ones to edit.
    let contact: { phone: string; email: string | null };
    try {
      contact = await usersApi.revealUserContact(user.id);
    } catch {
      toast.error("Couldn't load this user's details.");
      return;
    }
    setEditForm({
      id: user.id,
      name: user.name,
      phone: contact.phone,
      email: contact.email ?? "",
      newPassword: "",
    });
    setEditError(null);
    setIsEditModalOpen(true);
  }

  function closeEditModal() {
    setIsEditModalOpen(false);
  }

  async function handleEditSave(event: FormEvent) {
    event.preventDefault();
    setEditError(null);

    if (!editForm.name.trim() || !editForm.phone.trim()) {
      setEditError("Name and mobile are required.");
      return;
    }
    if (!isValidPhone(editForm.phone)) {
      setEditError(PHONE_ERROR_MESSAGE);
      return;
    }

    setIsEditSubmitting(true);
    try {
      await usersApi.updateUser(editForm.id, {
        name: editForm.name.trim(),
        phone: editForm.phone.trim(),
        email: editForm.email.trim() || null,
      });
      if (editForm.newPassword) {
        await usersApi.resetUserPassword(editForm.id, editForm.newPassword);
      }
      toast.success(`"${editForm.name.trim()}" updated.`);
      setIsEditModalOpen(false);
      await refreshList();
      refreshStats();
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : "Failed to update account.");
    } finally {
      setIsEditSubmitting(false);
    }
  }

  async function toggleActive(user: usersApi.SafeUser) {
    await usersApi.updateUser(user.id, { isActive: !user.is_active });
    await refreshList();
    refreshStats();
  }

  // "off" or a delivery method — one select covers both the on/off switch
  // and which channel the code goes to.
  async function changeTwoFactor(user: usersApi.SafeUser, value: "off" | usersApi.TwoFactorMethod) {
    try {
      await usersApi.updateUser(
        user.id,
        value === "off" ? { twoFactorEnabled: false } : { twoFactorEnabled: true, twoFactorMethod: value },
      );
      toast.success(
        value === "off"
          ? `Two-step sign-in turned off for ${user.name}.`
          : `Two-step sign-in on for ${user.name} (${usersApi.TWO_FACTOR_METHOD_LABELS[value]}).`,
      );
      await refreshList();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't update two-step sign-in.");
    }
  }

  async function changeRole(user: usersApi.SafeUser, role: usersApi.UserRole) {
    await usersApi.updateUser(user.id, { role });
    await refreshList();
    refreshStats();
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Portal Users</h1>
          <p className="mt-1 text-sm text-muted">
            Who can log into this management portal. For the full staff roster (salary, Aadhar,
            address, etc.), see the Employees page.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="btn-premium flex items-center gap-1.5 self-start bg-primary text-surface hover:bg-primary-600 sm:self-auto"
        >
          <PlusIcon className="h-4 w-4" /> Add Portal User
        </button>
      </div>

      {stats ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <StatCard label="Total" value={stats.total} icon={<PortalUsersIcon />} />
          <StatCard label="Managers" value={stats.managers} icon={<PortalUsersIcon />} />
          <StatCard label="Employees" value={stats.employees} icon={<PortalUsersIcon />} />
          <StatCard label="Active" value={stats.active} icon={<PortalUsersIcon />} />
        </div>
      ) : null}

      <div className="mt-6 flex flex-col gap-3 border border-border bg-surface p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="text-sm font-medium text-foreground sm:min-w-[200px] sm:flex-1">
          Search
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, username, email, or phone"
            className={inputClasses}
          />
        </label>
        <label className="text-sm font-medium text-foreground">
          Role
          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value as typeof roleFilter)}
            className={inputClasses}
          >
            <option value="all">All</option>
            <option value="employee">Employee</option>
            <option value="manager">Manager</option>
          </select>
        </label>
      </div>

      <div className="mt-3 overflow-x-auto border border-border bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Username</th>
              <th className="px-4 py-3 font-medium">Contact</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium" title="Two-step sign-in">2FA</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td className="px-4 py-4 text-muted" colSpan={7}>
                  Loading…
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-muted" colSpan={7}>
                  No portal users yet.
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 text-foreground">{user.name}</td>
                  <td className="px-4 py-3 text-muted">{user.username}</td>
                  <td className="px-4 py-3 text-muted">
                    <RevealableContact
                      phone={user.phone}
                      email={user.email}
                      onReveal={() => usersApi.revealUserContact(user.id)}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={user.role}
                      onChange={(event) => changeRole(user, event.target.value as usersApi.UserRole)}
                      className="border border-border bg-surface px-2 py-1 text-xs text-foreground outline-none focus:border-primary"
                    >
                      <option value="employee">Employee</option>
                      <option value="manager">Manager</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(user)}
                      title={user.is_active ? "Click to deactivate" : "Click to activate"}
                      className="rounded-full transition hover:opacity-70"
                    >
                      <StatusBadge tone={user.is_active ? "good" : "neutral"}>
                        {user.is_active ? "Active" : "Inactive"}
                      </StatusBadge>
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Two-step sign-in for ${user.name}`}
                      value={user.two_factor_enabled ? user.two_factor_method : "off"}
                      onChange={(event) =>
                        changeTwoFactor(user, event.target.value as "off" | usersApi.TwoFactorMethod)
                      }
                      className="border border-border bg-surface px-2 py-1 text-xs text-foreground outline-none focus:border-primary"
                    >
                      <option value="off">Off</option>
                      <option value="email">Email</option>
                      <option value="whatsapp">WhatsApp</option>
                      <option value="both">Email + WhatsApp</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEditModal(user)}
                      className="inline-flex items-center gap-1 text-xs text-primary-700 hover:underline"
                    >
                      <EditIcon className="h-3.5 w-3.5" /> Edit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />

      <Modal isOpen={isModalOpen} onClose={closeModal}>
        <h2 className="font-semibold text-foreground">Add Portal User</h2>
        <form onSubmit={handleCreate} className="mt-4 flex flex-col gap-3">
          <label className="text-sm font-medium text-foreground">
            Name
            <input
              value={form.name}
              onChange={(event) => updateName(event.target.value)}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Username
            <input
              value={form.username}
              onChange={(event) => updateUsername(event.target.value)}
              placeholder="auto-generated from name - edit if you like"
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Mobile
            <input
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Email (optional)
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              className={inputClasses}
            />
          </label>
          <PasswordField
            label="Temporary Password"
            value={form.password}
            onChange={(password) => setForm({ ...form, password })}
          />
          <label className="text-sm font-medium text-foreground">
            Role
            <select
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value as usersApi.UserRole })}
              className={inputClasses}
            >
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
            </select>
          </label>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-premium flex-1 bg-primary text-surface hover:bg-primary-600 disabled:opacity-60"
            >
              {isSubmitting ? "Adding…" : "Add Portal User"}
            </button>
            <button
              type="button"
              onClick={closeModal}
              className="border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-background"
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={isEditModalOpen} onClose={closeEditModal}>
        <h2 className="font-semibold text-foreground">Edit Portal User</h2>
        <form onSubmit={handleEditSave} className="mt-4 flex flex-col gap-3">
          <label className="text-sm font-medium text-foreground">
            Name
            <input
              value={editForm.name}
              onChange={(event) => setEditForm({ ...editForm, name: event.target.value })}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Mobile
            <input
              value={editForm.phone}
              onChange={(event) => setEditForm({ ...editForm, phone: event.target.value })}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Email (optional)
            <input
              type="email"
              value={editForm.email}
              onChange={(event) => setEditForm({ ...editForm, email: event.target.value })}
              className={inputClasses}
            />
          </label>
          <div className="border-t border-border pt-3">
            <PasswordField
              label="Reset Password (optional)"
              placeholder="Leave blank to keep their current password"
              value={editForm.newPassword}
              onChange={(newPassword) => setEditForm({ ...editForm, newPassword })}
            />
            <p className="mt-1 text-xs text-muted">
              If they're locked out, set a new temporary password here - they'll be asked to
              change it at next login, same as a brand-new account.
            </p>
          </div>

          {editError ? <p className="text-sm text-red-600">{editError}</p> : null}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isEditSubmitting}
              className="btn-premium flex-1 bg-primary text-surface hover:bg-primary-600 disabled:opacity-60"
            >
              {isEditSubmitting ? "Saving…" : "Save Changes"}
            </button>
            <button
              type="button"
              onClick={closeEditModal}
              className="border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-background"
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
