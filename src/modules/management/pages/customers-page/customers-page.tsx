import { ConsentBadge, CustomerConsentModal } from "./customer-consent";
import { useEffect, useState, type FormEvent } from "react";
import * as customersApi from "../../../../apis/customers-api";
import { ApiError } from "../../../../apis/api-client";
import { isValidPhone, PHONE_ERROR_MESSAGE } from "../../../../shared/lib/phone";
import { useDebouncedValue } from "../../../../shared/lib/use-debounced-value";
import { StatCard } from "../../../../shared/components/stat-card/stat-card";
import { Pagination } from "../../../../shared/components/pagination/pagination";
import { Modal } from "../../../../shared/components/modal/modal";
import { useToast } from "../../../../shared/components/toast/toast-context";
import { CustomersIcon, PlusIcon, EditIcon, TrashIcon, EyeIcon } from "../../../../shared/components/icons/icons";

const PAGE_SIZE = 20;

const inputClasses =
  "mt-1 w-full border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

const emptyForm = { name: "", phone: "", email: "", address: "", notes: "" };

export function CustomersPage() {
  const toast = useToast();
  const [customers, setCustomers] = useState<customersApi.Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<customersApi.CustomerStats | null>(null);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [page, setPage] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [consentCustomer, setConsentCustomer] = useState<customersApi.Customer | null>(null);
  // Phone/email arrive masked; "View" fetches the real ones (logged).
  const [revealed, setRevealed] = useState<Record<string, { phone: string; email: string | null }>>({});

  async function toggleReveal(customer: customersApi.Customer) {
    if (revealed[customer.id]) {
      setRevealed(({ [customer.id]: _hidden, ...rest }) => rest);
      return;
    }
    try {
      const contact = await customersApi.revealCustomerContact(customer.id);
      setRevealed((current) => ({ ...current, [customer.id]: contact }));
    } catch {
      toast.error("Couldn't load contact details.");
    }
  }

  function contactOf(customer: customersApi.Customer) {
    return revealed[customer.id] ?? { phone: customer.phone, email: customer.email };
  }

  function refreshStats() {
    customersApi.getCustomerStats().then(setStats);
  }

  function refreshList() {
    setIsLoading(true);
    return customersApi
      .listCustomersPaged({ page, pageSize: PAGE_SIZE, search: debouncedSearch || undefined })
      .then((result) => {
        setCustomers(result.items);
        setTotal(result.total);
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    refreshStats();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  useEffect(() => {
    refreshList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch]);

  function openAddModal() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
    setIsModalOpen(true);
  }

  async function openEditModal(customer: customersApi.Customer) {
    let contact = revealed[customer.id];
    if (!contact) {
      try {
        contact = await customersApi.revealCustomerContact(customer.id);
      } catch {
        toast.error("Couldn't load this customer's details.");
        return;
      }
    }
    setEditingId(customer.id);
    setForm({
      name: customer.name ?? "",
      phone: contact.phone,
      email: contact.email ?? "",
      address: customer.address?.line1 ?? "",
      notes: customer.notes ?? "",
    });
    setError(null);
    setIsModalOpen(true);
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!form.phone.trim()) {
      setError("Mobile number is required.");
      return;
    }
    if (!isValidPhone(form.phone)) {
      setError(PHONE_ERROR_MESSAGE);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: form.name.trim() || null,
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        address: form.address.trim() ? { line1: form.address.trim() } : null,
        notes: form.notes.trim() || null,
      };
      if (editingId) {
        await customersApi.updateCustomer(editingId, payload);
        toast.success("Customer updated.");
      } else {
        await customersApi.createCustomer(payload);
        toast.success("Customer added.");
      }
      setIsModalOpen(false);
      setForm(emptyForm);
      setEditingId(null);
      await refreshList();
      refreshStats();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to save customer.";
      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(customer: customersApi.Customer) {
    if (!confirm(`Delete "${customer.name ?? customer.phone}"? This can't be undone.`)) return;
    try {
      await customersApi.deleteCustomer(customer.id);
      toast.success(`"${customer.name ?? customer.phone}" deleted.`);
      await refreshList();
      refreshStats();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete customer.");
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Customers</h1>
          <p className="mt-1 text-sm text-muted">Saved customer records - reusable across appointments.</p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="btn-premium flex items-center gap-1.5 self-start bg-primary text-surface hover:bg-primary-600 sm:self-auto"
        >
          <PlusIcon className="h-4 w-4" /> Add Customer
        </button>
      </div>

      {stats ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <StatCard label="Total Customers" value={stats.total} icon={<CustomersIcon />} />
          <StatCard label="New Today" value={stats.today} icon={<CustomersIcon />} />
          <StatCard label="New This Month" value={stats.month} icon={<CustomersIcon />} />
        </div>
      ) : null}

      <div className="mt-6 border border-border bg-surface p-4">
        <label className="text-sm font-medium text-foreground sm:max-w-sm">
          Search
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, phone, or email"
            className={inputClasses}
          />
        </label>
      </div>

      {!isLoading && search.trim() ? (
        <p className="mt-3 text-sm text-muted">Showing {total} matching customers.</p>
      ) : null}

      {isLoading ? (
        <p className="mt-3 text-muted">Loading…</p>
      ) : customers.length === 0 ? (
        <p className="mt-3 border border-border bg-surface p-4 text-muted">
          {search.trim() ? "No customers match this search." : "No customers yet."}
        </p>
      ) : (
        <>
          {/* Mobile: stacked cards instead of a horizontally-scrolling table. */}
          <div className="mt-3 flex flex-col gap-3 sm:hidden">
            {customers.map((customer) => (
              <div key={customer.id} className="border border-border bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-foreground">{customer.name ?? <span className="text-ink-400">No name</span>}</p>
                  <div className="flex shrink-0 gap-3">
                    <button
                      type="button"
                      onClick={() => openEditModal(customer)}
                      className="inline-flex items-center gap-1 text-xs text-primary-700"
                    >
                      <EditIcon className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(customer)}
                      className="inline-flex items-center gap-1 text-xs text-muted hover:text-red-600"
                    >
                      <TrashIcon className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
                <div className="mt-1 flex items-center gap-2 text-sm text-muted">
                  <span className="tabular-nums">{contactOf(customer).phone}</span>
                  <RevealButton isRevealed={Boolean(revealed[customer.id])} onClick={() => toggleReveal(customer)} />
                </div>
                <div className="mt-2">
                  <ConsentBadge customer={customer} onClick={() => setConsentCustomer(customer)} />
                </div>
                {contactOf(customer).email ? <p className="text-sm text-muted">{contactOf(customer).email}</p> : null}
                {customer.address?.line1 ? (
                  <p className="mt-1 text-xs text-muted">{customer.address.line1}</p>
                ) : null}
              </div>
            ))}
          </div>

          <div className="mt-3 hidden overflow-x-auto border border-border bg-surface sm:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Address</th>
                  <th className="px-4 py-3 font-medium">Consent</th>
                  <th className="px-4 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 text-foreground">{customer.name ?? <span className="text-ink-400">No name</span>}</td>
                    <td className="px-4 py-3 text-muted tabular-nums">
                      <span className="inline-flex items-center gap-2">
                        {contactOf(customer).phone}
                        <RevealButton
                          isRevealed={Boolean(revealed[customer.id])}
                          onClick={() => toggleReveal(customer)}
                        />
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted">{contactOf(customer).email ?? "-"}</td>
                    <td className="px-4 py-3 text-muted">{customer.address?.line1 ?? "-"}</td>
                    <td className="px-4 py-3">
                      <ConsentBadge customer={customer} onClick={() => setConsentCustomer(customer)} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(customer)}
                        className="mr-3 inline-flex items-center gap-1 text-xs text-primary-700 hover:underline"
                      >
                        <EditIcon className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(customer)}
                        className="inline-flex items-center gap-1 text-xs text-muted hover:text-red-600"
                      >
                        <TrashIcon className="h-3.5 w-3.5" /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
        </>
      )}

      <CustomerConsentModal
        customer={consentCustomer}
        onClose={() => setConsentCustomer(null)}
        onChanged={refreshList}
      />

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
        <h2 className="font-semibold text-foreground">{editingId ? "Edit Customer" : "Add Customer"}</h2>
        <form onSubmit={handleSave} className="mt-4 flex flex-col gap-3">
          <label className="text-sm font-medium text-foreground">
            Name (optional)
            <input
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Phone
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
          <label className="text-sm font-medium text-foreground">
            Address (optional)
            <input
              value={form.address}
              onChange={(event) => setForm({ ...form, address: event.target.value })}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Notes (optional)
            <input
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
              className={inputClasses}
            />
          </label>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-premium flex-1 bg-primary text-surface hover:bg-primary-600 disabled:opacity-60"
            >
              {isSubmitting ? "Saving…" : editingId ? "Save Changes" : "Add Customer"}
            </button>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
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

function RevealButton({ isRevealed, onClick }: { isRevealed: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={isRevealed ? "Hide contact details" : "View contact details"}
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium text-ink-600 ring-1 ring-ink-200 transition hover:text-ink-900 hover:ring-ink-900"
    >
      <EyeIcon className="h-3.5 w-3.5" />
      {isRevealed ? "Hide" : "View"}
    </button>
  );
}
