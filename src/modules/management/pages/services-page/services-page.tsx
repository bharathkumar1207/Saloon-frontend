import { useEffect, useRef, useState, type FormEvent } from "react";
import * as servicesApi from "../../../../apis/services-api";
import { ApiError } from "../../../../apis/api-client";
import { resolveImageUrl } from "../../../../apis/api-client";
import { EditIcon, TrashIcon, ServicesIcon, PlusIcon } from "../../../../shared/components/icons/icons";
import { StatCard } from "../../../../shared/components/stat-card/stat-card";
import { StatusBadge } from "../../../../shared/components/status-badge/status-badge";
import { Pagination } from "../../../../shared/components/pagination/pagination";
import { Modal } from "../../../../shared/components/modal/modal";
import { useToast } from "../../../../shared/components/toast/toast-context";
import { useDebouncedValue } from "../../../../shared/lib/use-debounced-value";

const inputClasses =
  "mt-1 w-full border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

const PAGE_SIZE = 10;

const emptyForm = {
  id: null as string | null,
  category: "",
  name: "",
  description: "",
  price: "",
  durationMinutes: "",
  imageUrl: null as string | null,
};

export function ServicesPage() {
  const toast = useToast();
  const [services, setServices] = useState<servicesApi.Service[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<servicesApi.ServiceStats | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [page, setPage] = useState(1);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  const fileInputRef = useRef<HTMLInputElement>(null);

  function refreshStats() {
    servicesApi.getServiceStats().then(setStats);
    servicesApi.listServiceCategories().then(setCategories);
  }

  function refreshList() {
    setIsLoading(true);
    return servicesApi
      .listServicesPaged({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined,
        category: categoryFilter || undefined,
        status: statusFilter === "all" ? undefined : statusFilter,
      })
      .then((result) => {
        setServices(result.items);
        setTotal(result.total);
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    refreshStats();
  }, []);

  const hasFilters = search.trim() !== "" || categoryFilter !== "" || statusFilter !== "all";

  function clearFilters() {
    setSearch("");
    setCategoryFilter("");
    setStatusFilter("all");
  }

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, categoryFilter, statusFilter]);

  useEffect(() => {
    refreshList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, categoryFilter, statusFilter]);

  function resetForm() {
    setForm(emptyForm);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function openAddModal() {
    resetForm();
    setError(null);
    setIsModalOpen(true);
  }

  function openEditModal(service: servicesApi.Service) {
    setForm({
      id: service.id,
      category: service.category,
      name: service.name,
      description: service.description ?? "",
      price: service.price,
      durationMinutes: service.duration_minutes?.toString() ?? "",
      imageUrl: service.image_url,
    });
    setError(null);
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    resetForm();
  }

  async function handleImageSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setError(null);
    try {
      const { url } = await servicesApi.uploadServiceImage(
        file,
        form.name.trim() || undefined,
        form.category.trim() || undefined,
      );
      setForm((prev) => ({ ...prev, imageUrl: url }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to upload image.");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!form.category.trim() || !form.name.trim() || !form.price) {
      setError("Category, name, and price are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        category: form.category.trim(),
        name: form.name.trim(),
        description: form.description.trim() || null,
        price: Number(form.price),
        durationMinutes: form.durationMinutes ? Number(form.durationMinutes) : null,
        imageUrl: form.imageUrl,
      };

      if (form.id) {
        await servicesApi.updateService(form.id, payload);
        toast.success(`"${payload.name}" updated.`);
      } else {
        await servicesApi.createService(payload);
        toast.success(`"${payload.name}" added.`);
      }
      setIsModalOpen(false);
      resetForm();
      await refreshList();
      refreshStats();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to save service.";
      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function toggleActive(service: servicesApi.Service) {
    await servicesApi.updateService(service.id, { isActive: !service.is_active });
    await refreshList();
    refreshStats();
  }

  async function handleDelete(service: servicesApi.Service) {
    if (!confirm(`Delete "${service.name}"? This can't be undone.`)) return;
    await servicesApi.deleteService(service.id);
    if (form.id === service.id) closeModal();
    await refreshList();
    refreshStats();
    toast.success(`"${service.name}" deleted.`);
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-foreground">Services</h1>
        <button
          type="button"
          onClick={openAddModal}
          className="btn-premium flex items-center gap-1.5 self-start bg-primary text-surface hover:bg-primary-600 sm:self-auto"
        >
          <PlusIcon className="h-4 w-4" /> Add Service
        </button>
      </div>

      {stats ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <StatCard label="Total Services" value={stats.total} icon={<ServicesIcon />} />
          <StatCard label="Categories" value={stats.categories} icon={<ServicesIcon />} />
          <StatCard label="Active Services" value={stats.active} icon={<ServicesIcon />} />
        </div>
      ) : null}

      <div className="mt-6 flex flex-col gap-3 border border-border bg-surface p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="text-sm font-medium text-foreground sm:min-w-[200px] sm:flex-1">
          Search
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Service name"
            className={`mt-1 ${inputClasses}`}
          />
        </label>
        <label className="text-sm font-medium text-foreground">
          Category
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className={`mt-1 ${inputClasses}`}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-foreground">
          Status
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
            className={`mt-1 ${inputClasses}`}
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </label>
        {hasFilters ? (
          <button
            type="button"
            onClick={clearFilters}
            className="self-start px-3 py-2 text-sm font-medium text-muted hover:text-foreground sm:self-auto"
          >
            Clear
          </button>
        ) : null}
      </div>

      {!isLoading && hasFilters ? (
        <p className="mt-3 text-sm text-muted">Showing {total} matching services.</p>
      ) : null}

      <div className="mt-3 overflow-x-auto border border-border bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-4 py-3 font-medium">Image</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 text-right font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td className="px-4 py-4 text-muted" colSpan={6}>
                  Loading…
                </td>
              </tr>
            ) : services.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-muted" colSpan={6}>
                  {hasFilters ? "No services match these filters." : "No services yet."}
                </td>
              </tr>
            ) : (
              services.map((service) => (
                <tr key={service.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">
                    {service.image_url ? (
                      <img
                        src={resolveImageUrl(service.image_url) ?? undefined}
                        alt={service.name}
                        className="h-10 w-10 rounded object-cover"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded bg-background" />
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted">{service.category}</td>
                  <td className="px-4 py-3 text-foreground">{service.name}</td>
                  <td className="px-4 py-3 text-right font-medium text-foreground">
                    ₹{Number(service.price).toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(service)}
                      title={service.is_active ? "Click to deactivate" : "Click to activate"}
                      className="rounded-full transition hover:opacity-70"
                    >
                      <StatusBadge tone={service.is_active ? "good" : "neutral"}>
                        {service.is_active ? "Active" : "Inactive"}
                      </StatusBadge>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEditModal(service)}
                      className="mr-3 inline-flex items-center gap-1 text-xs text-primary-700 hover:underline"
                    >
                      <EditIcon className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(service)}
                      className="inline-flex items-center gap-1 text-xs text-muted hover:text-red-600"
                    >
                      <TrashIcon className="h-3.5 w-3.5" /> Delete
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
        <h2 className="font-semibold text-foreground">{form.id ? "Edit Service" : "Add Service"}</h2>
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          <div>
            <span className="text-sm font-medium text-foreground">Image</span>
            <div className="mt-1 flex items-center gap-3">
              {form.imageUrl ? (
                <img
                  src={resolveImageUrl(form.imageUrl) ?? undefined}
                  alt=""
                  className="h-14 w-14 rounded object-cover"
                />
              ) : (
                <div className="h-14 w-14 rounded bg-background" />
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                disabled={isUploading}
                className="text-xs text-muted"
              />
            </div>
            {isUploading ? <p className="mt-1 text-xs text-muted">Uploading…</p> : null}
          </div>
          <label className="text-sm font-medium text-foreground">
            Category
            <input
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value })}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Name
            <input
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Description (optional)
            <input
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Price
            <input
              type="number"
              min={0}
              value={form.price}
              onChange={(event) => setForm({ ...form, price: event.target.value })}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Duration (minutes, optional)
            <input
              type="number"
              min={0}
              value={form.durationMinutes}
              onChange={(event) => setForm({ ...form, durationMinutes: event.target.value })}
              className={inputClasses}
            />
          </label>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isSubmitting || isUploading}
              className="btn-premium flex-1 bg-primary text-surface hover:bg-primary-600 disabled:opacity-60"
            >
              {isSubmitting ? "Saving…" : form.id ? "Update Service" : "Add Service"}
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
    </div>
  );
}
