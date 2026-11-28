import { useEffect, useState, type FormEvent } from "react";
import * as appointmentsApi from "../../../../apis/appointments-api";
import * as servicesApi from "../../../../apis/services-api";
import * as customersApi from "../../../../apis/customers-api";
import { ApiError } from "../../../../apis/api-client";
import { parseIstInput, toIstInputValue } from "../../../../shared/lib/time-zone";
import { formatDateTime } from "../../../../shared/lib/format-date";
import { StatCard } from "../../../../shared/components/stat-card/stat-card";
import { StatusBadge } from "../../../../shared/components/status-badge/status-badge";
import { appointmentStatusTone } from "../../../../shared/lib/status-tone";
import { AppointmentsIcon, PlusIcon, EditIcon, EyeIcon } from "../../../../shared/components/icons/icons";
import { Modal } from "../../../../shared/components/modal/modal";
import { useToast } from "../../../../shared/components/toast/toast-context";
import { Pagination } from "../../../../shared/components/pagination/pagination";
import { LocationMapView } from "../../../../shared/components/location-map-view/location-map-view";
import { isValidPhone, PHONE_ERROR_MESSAGE } from "../../../../shared/lib/phone";
import { useDebouncedValue } from "../../../../shared/lib/use-debounced-value";

const PAGE_SIZE = 20;

const inputClasses =
  "mt-1 w-full border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

const statusOptions: appointmentsApi.AppointmentStatus[] = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
];

const emptyCreateForm = {
  customerName: "",
  customerPhone: "",
  serviceIds: [] as string[],
  appointmentDate: "",
  notes: "",
};

// datetime-local needs "YYYY-MM-DDTHH:mm" in local time, not the ISO string
// the API returns (which is UTC) — this converts without the timezone
// shifting the displayed value.
function toDateTimeLocalValue(iso: string): string {
  return toIstInputValue(iso);
}

function nowDateTimeLocalValue(): string {
  return toDateTimeLocalValue(new Date().toISOString());
}

type EditServiceEntry = { key: string; serviceId?: string; requestedService?: string };

export function AppointmentsPage() {
  const toast = useToast();
  const [appointments, setAppointments] = useState<appointmentsApi.Appointment[]>([]);
  const [total, setTotal] = useState(0);
  const [services, setServices] = useState<servicesApi.Service[]>([]);
  const [customers, setCustomers] = useState<customersApi.Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<appointmentsApi.AppointmentStats | null>(null);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [statusFilter, setStatusFilter] = useState<appointmentsApi.AppointmentStatus | "">("");
  const [locationFilter, setLocationFilter] = useState<appointmentsApi.AppointmentLocationType | "">("");
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [viewing, setViewing] = useState<appointmentsApi.Appointment | null>(null);
  const [editing, setEditing] = useState<appointmentsApi.Appointment | null>(null);
  const [editForm, setEditForm] = useState({
    // Public bookings arrive as free-text requestedService lines until
    // staff match them to a catalog serviceId — the edit form has to show
    // and let staff remove/keep those, not just catalog-matched ones.
    serviceEntries: [] as EditServiceEntry[],
    appointmentDate: "",
    status: "pending" as appointmentsApi.AppointmentStatus,
    notes: "",
  });
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  useEffect(() => {
    refreshStats();
    Promise.all([
      servicesApi.listServices().then(setServices),
      customersApi.listCustomers().then(setCustomers),
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function serviceNames(appointment: appointmentsApi.Appointment): string {
    if (appointment.services.length === 0) return "-";
    return appointment.services
      .map((line) => {
        if (line.service_id) {
          return services.find((service) => service.id === line.service_id)?.name ?? "Unknown service";
        }
        // Public booking requests arrive with only a free-text pick from
        // the price list until staff match it to a priced catalog service.
        return line.requested_service ? `${line.requested_service} (requested)` : "-";
      })
      .join(", ");
  }

  function homeAddress(appointment: appointmentsApi.Appointment): string | null {
    const customer = customers.find((candidate) => candidate.id === appointment.customer_id);
    return customer?.address?.line1 ?? null;
  }

  function customerFor(appointment: appointmentsApi.Appointment): customersApi.Customer | null {
    return customers.find((candidate) => candidate.id === appointment.customer_id) ?? null;
  }

  const hasFilters = search.trim() !== "" || statusFilter !== "" || locationFilter !== "";

  function clearFilters() {
    setSearch("");
    setStatusFilter("");
    setLocationFilter("");
  }

  function refreshList() {
    setIsLoading(true);
    return appointmentsApi
      .listAppointmentsPaged({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        locationType: locationFilter || undefined,
      })
      .then((result) => {
        setAppointments(result.items);
        setTotal(result.total);
      })
      .finally(() => setIsLoading(false));
  }

  function refreshStats() {
    appointmentsApi.getAppointmentStats().then(setStats);
  }

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, locationFilter]);

  useEffect(() => {
    refreshList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, statusFilter, locationFilter]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setCreateError(null);

    if (
      !createForm.customerName.trim() ||
      !createForm.customerPhone.trim() ||
      createForm.serviceIds.length === 0 ||
      !createForm.appointmentDate
    ) {
      setCreateError("Customer name, phone, at least one service, and date/time are required.");
      return;
    }
    if (!isValidPhone(createForm.customerPhone)) {
      setCreateError(PHONE_ERROR_MESSAGE);
      return;
    }
    if (parseIstInput(createForm.appointmentDate) < new Date()) {
      setCreateError("Please pick a date and time that hasn't already passed.");
      return;
    }

    setIsCreating(true);
    try {
      await appointmentsApi.createAppointment({
        customerName: createForm.customerName.trim(),
        customerPhone: createForm.customerPhone.trim(),
        services: createForm.serviceIds.map((serviceId) => ({ serviceId })),
        appointmentDate: parseIstInput(createForm.appointmentDate).toISOString(),
        notes: createForm.notes.trim() || null,
      });
      setCreateForm(emptyCreateForm);
      setIsCreateOpen(false);
      await refreshList();
      refreshStats();
      toast.success("Appointment created.");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to create appointment.";
      setCreateError(message);
      toast.error(message);
    } finally {
      setIsCreating(false);
    }
  }

  function openEdit(appointment: appointmentsApi.Appointment) {
    setEditing(appointment);
    setEditForm({
      serviceEntries: appointment.services.map((line) => ({
        key: line.id,
        serviceId: line.service_id ?? undefined,
        requestedService: line.requested_service ?? undefined,
      })),
      appointmentDate: toDateTimeLocalValue(appointment.appointment_date),
      status: appointment.status,
      notes: appointment.notes ?? "",
    });
    setEditError(null);
  }

  function closeEdit() {
    setEditing(null);
  }

  // Reschedules can't move into the past, but an appointment that's
  // already in the past (e.g. editing notes on a completed visit) stays
  // editable without the date field itself being flagged invalid.
  function editMinDateTime(appointment: appointmentsApi.Appointment): string {
    const now = nowDateTimeLocalValue();
    const original = toDateTimeLocalValue(appointment.appointment_date);
    return original < now ? original : now;
  }

  async function handleSaveEdit(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setEditError(null);

    // Cancelled/no-show appointments don't need a valid service list or a
    // future reschedule time — staff are just recording that it didn't
    // happen, not planning a visit.
    const needsSchedule = editForm.status !== "cancelled" && editForm.status !== "no_show";
    if (needsSchedule) {
      if (editForm.serviceEntries.length === 0 || !editForm.appointmentDate) {
        setEditError("At least one service and a date/time are required.");
        return;
      }
      if (editForm.appointmentDate < editMinDateTime(editing)) {
        setEditError("Please pick a date and time that hasn't already passed.");
        return;
      }
    }

    setIsSavingEdit(true);
    try {
      await appointmentsApi.updateAppointment(editing.id, {
        ...(editForm.serviceEntries.length > 0
          ? {
              services: editForm.serviceEntries.map((entry) =>
                entry.serviceId
                  ? { serviceId: entry.serviceId }
                  : { requestedService: entry.requestedService },
              ),
            }
          : {}),
        ...(editForm.appointmentDate
          ? { appointmentDate: parseIstInput(editForm.appointmentDate).toISOString() }
          : {}),
        status: editForm.status,
        notes: editForm.notes.trim() || null,
      });
      closeEdit();
      await refreshList();
      refreshStats();
      toast.success("Appointment updated.");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to update appointment.";
      setEditError(message);
      toast.error(message);
    } finally {
      setIsSavingEdit(false);
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-foreground">Appointments</h1>
        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="btn-premium flex items-center gap-1.5 self-start bg-primary text-surface hover:bg-primary-600 sm:self-auto"
        >
          <PlusIcon className="h-4 w-4" /> New Appointment
        </button>
      </div>

      {stats ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Today" value={stats.today} icon={<AppointmentsIcon />} />
          <StatCard label="Upcoming" value={stats.upcoming} icon={<AppointmentsIcon />} />
          <StatCard label="Completed" value={stats.completed} icon={<AppointmentsIcon />} />
          <StatCard label="Cancelled / No-show" value={stats.cancelled} icon={<AppointmentsIcon />} />
        </div>
      ) : null}

      <div className="mt-6 flex flex-col gap-3 border border-border bg-surface p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="text-sm font-medium text-foreground sm:min-w-[200px] sm:flex-1">
          Search
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Customer name, phone, or service"
            className={inputClasses}
          />
        </label>
        <label className="text-sm font-medium text-foreground">
          Status
          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as appointmentsApi.AppointmentStatus | "")
            }
            className={inputClasses}
          >
            <option value="">All statuses</option>
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status.replace("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-foreground">
          Type
          <select
            value={locationFilter}
            onChange={(event) =>
              setLocationFilter(event.target.value as appointmentsApi.AppointmentLocationType | "")
            }
            className={inputClasses}
          >
            <option value="">All types</option>
            <option value="in_studio">In-Studio</option>
            <option value="home_service">At Home</option>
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
        <p className="mt-3 text-sm text-muted">Showing {total} matching appointments.</p>
      ) : null}

      <div className="mt-3 overflow-x-auto border border-border bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Service</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Date</th>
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
            ) : appointments.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-muted" colSpan={6}>
                  {hasFilters ? "No appointments match these filters." : "No appointments yet."}
                </td>
              </tr>
            ) : (
              appointments.map((appointment) => (
                <tr key={appointment.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 text-foreground">
                    {appointment.customer_name}
                    <div className="text-xs text-muted">{appointment.customer_phone}</div>
                  </td>
                  <td className="px-4 py-3 text-muted">{serviceNames(appointment)}</td>
                  <td className="px-4 py-3 text-muted">
                    {appointment.location_type === "home_service" ? (
                      <span>
                        At Home
                        {homeAddress(appointment) ? (
                          <div className="text-xs text-muted">{homeAddress(appointment)}</div>
                        ) : null}
                      </span>
                    ) : (
                      "In-Studio"
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {formatDateTime(appointment.appointment_date)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={appointmentStatusTone(appointment.status)}>
                      {appointment.status.replace("_", " ")}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setViewing(appointment)}
                      className="mr-3 inline-flex items-center gap-1 text-xs text-foreground hover:underline"
                    >
                      <EyeIcon className="h-3.5 w-3.5" /> View
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(appointment)}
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

      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)}>
        <h2 className="font-semibold text-foreground">New Appointment</h2>
        <form onSubmit={handleCreate} className="mt-4 flex flex-col gap-3">
          <label className="text-sm font-medium text-foreground">
            Customer Name
            <input
              value={createForm.customerName}
              onChange={(event) => setCreateForm({ ...createForm, customerName: event.target.value })}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Customer Phone
            <input
              value={createForm.customerPhone}
              onChange={(event) => setCreateForm({ ...createForm, customerPhone: event.target.value })}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Services
            <select
              value=""
              onChange={(event) => {
                const value = event.target.value;
                if (value && !createForm.serviceIds.includes(value)) {
                  setCreateForm({ ...createForm, serviceIds: [...createForm.serviceIds, value] });
                }
              }}
              className={inputClasses}
            >
              <option value="">Add a service…</option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
            {createForm.serviceIds.length > 0 ? (
              <ul className="mt-2 flex flex-wrap gap-2">
                {createForm.serviceIds.map((serviceId) => (
                  <li
                    key={serviceId}
                    className="flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground"
                  >
                    {services.find((service) => service.id === serviceId)?.name ?? "Unknown"}
                    <button
                      type="button"
                      aria-label="Remove service"
                      onClick={() =>
                        setCreateForm({
                          ...createForm,
                          serviceIds: createForm.serviceIds.filter((id) => id !== serviceId),
                        })
                      }
                      className="text-muted hover:text-foreground"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </label>
          <label className="text-sm font-medium text-foreground">
            Date &amp; Time
            <input
              type="datetime-local"
              min={nowDateTimeLocalValue()}
              value={createForm.appointmentDate}
              onChange={(event) => setCreateForm({ ...createForm, appointmentDate: event.target.value })}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Notes (optional)
            <input
              value={createForm.notes}
              onChange={(event) => setCreateForm({ ...createForm, notes: event.target.value })}
              className={inputClasses}
            />
          </label>

          {createError ? <p className="text-sm text-red-600">{createError}</p> : null}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isCreating}
              className="btn-premium flex-1 bg-primary text-surface hover:bg-primary-600 disabled:opacity-60"
            >
              {isCreating ? "Creating…" : "Create Appointment"}
            </button>
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-background"
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={editing !== null} onClose={closeEdit}>
        {editing ? (
          <>
            <h2 className="font-semibold text-foreground">Edit Appointment</h2>
            <p className="mt-1 text-sm text-muted">
              {editing.customer_name} · {editing.customer_phone}
            </p>
            <form onSubmit={handleSaveEdit} className="mt-4 flex flex-col gap-3">
              <label className="text-sm font-medium text-foreground">
                Services
                <select
                  value=""
                  onChange={(event) => {
                    const value = event.target.value;
                    if (value) {
                      setEditForm({
                        ...editForm,
                        serviceEntries: [
                          ...editForm.serviceEntries,
                          { key: `new-${value}-${Date.now()}`, serviceId: value },
                        ],
                      });
                    }
                  }}
                  className={inputClasses}
                >
                  <option value="">Add a service…</option>
                  {services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name}
                    </option>
                  ))}
                </select>
                {editForm.serviceEntries.length > 0 ? (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {editForm.serviceEntries.map((entry) => (
                      <li
                        key={entry.key}
                        className="flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground"
                      >
                        {entry.serviceId
                          ? (services.find((service) => service.id === entry.serviceId)?.name ?? "Unknown")
                          : `${entry.requestedService} (requested)`}
                        <button
                          type="button"
                          aria-label="Remove service"
                          onClick={() =>
                            setEditForm({
                              ...editForm,
                              serviceEntries: editForm.serviceEntries.filter((e) => e.key !== entry.key),
                            })
                          }
                          className="text-muted hover:text-foreground"
                        >
                          ✕
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-muted">No services on this appointment yet.</p>
                )}
              </label>
              <label className="text-sm font-medium text-foreground">
                Reschedule - Date &amp; Time
                <input
                  type="datetime-local"
                  min={editMinDateTime(editing)}
                  value={editForm.appointmentDate}
                  onChange={(event) => setEditForm({ ...editForm, appointmentDate: event.target.value })}
                  className={inputClasses}
                />
              </label>
              <label className="text-sm font-medium text-foreground">
                Status
                <select
                  value={editForm.status}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      status: event.target.value as appointmentsApi.AppointmentStatus,
                    })
                  }
                  className={inputClasses}
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-foreground">
                Notes (optional)
                <input
                  value={editForm.notes}
                  onChange={(event) => setEditForm({ ...editForm, notes: event.target.value })}
                  className={inputClasses}
                />
              </label>

              {editError ? <p className="text-sm text-red-600">{editError}</p> : null}

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="btn-premium flex-1 bg-primary text-surface hover:bg-primary-600 disabled:opacity-60"
                >
                  {isSavingEdit ? "Saving…" : "Save Changes"}
                </button>
                <button
                  type="button"
                  onClick={closeEdit}
                  className="border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-background"
                >
                  Cancel
                </button>
              </div>
            </form>
          </>
        ) : null}
      </Modal>

      <Modal isOpen={viewing !== null} onClose={() => setViewing(null)} maxWidthClassName="max-w-md">
        {viewing ? (
          <>
            <h2 className="font-semibold text-foreground">Appointment Details</h2>

            <div className="mt-4 flex flex-col gap-4 text-sm">
              <div>
                <p className="text-xs font-medium text-muted uppercase">Customer</p>
                <p className="mt-1 text-foreground">{viewing.customer_name}</p>
                <p className="text-muted">{viewing.customer_phone}</p>
                {viewing.customer_email ? <p className="text-muted">{viewing.customer_email}</p> : null}
              </div>

              <div>
                <p className="text-xs font-medium text-muted uppercase">Services</p>
                <p className="mt-1 text-foreground">{serviceNames(viewing)}</p>
              </div>

              <div>
                <p className="text-xs font-medium text-muted uppercase">Date &amp; Time</p>
                <p className="mt-1 text-foreground">{formatDateTime(viewing.appointment_date)}</p>
              </div>

              <div>
                <p className="text-xs font-medium text-muted uppercase">Status</p>
                <p className="mt-1">
                  <StatusBadge tone={appointmentStatusTone(viewing.status)}>
                    {viewing.status.replace("_", " ")}
                  </StatusBadge>
                </p>
              </div>

              {viewing.notes ? (
                <div>
                  <p className="text-xs font-medium text-muted uppercase">Notes</p>
                  <p className="mt-1 text-foreground">{viewing.notes}</p>
                </div>
              ) : null}

              {viewing.location_type === "home_service" ? (
                <div>
                  <p className="text-xs font-medium text-muted uppercase">Service Address</p>
                  {(() => {
                    const address = customerFor(viewing)?.address;
                    if (!address) {
                      return <p className="mt-1 text-muted">No address on file.</p>;
                    }
                    return (
                      <div className="mt-1 flex flex-col gap-1">
                        <p className="text-foreground">{address.line1}</p>
                        {address.line2 ? <p className="text-foreground">{address.line2}</p> : null}
                        {address.landmark ? (
                          <p className="text-muted">Landmark: {address.landmark}</p>
                        ) : null}
                        {address.city || address.pincode ? (
                          <p className="text-muted">
                            {[address.city, address.pincode].filter(Boolean).join(" · ")}
                          </p>
                        ) : null}
                        {typeof address.lat === "number" && typeof address.lng === "number" ? (
                          <>
                            <div className="mt-2">
                              <LocationMapView lat={address.lat} lng={address.lng} />
                            </div>
                            <a
                              href={`https://www.google.com/maps?q=${address.lat},${address.lng}`}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 text-xs text-primary-700 hover:underline"
                            >
                              Open in Google Maps
                            </a>
                          </>
                        ) : (
                          <p className="mt-1 text-xs text-muted">No pin dropped for this address.</p>
                        )}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div>
                  <p className="text-xs font-medium text-muted uppercase">Location</p>
                  <p className="mt-1 text-foreground">In-Studio</p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setViewing(null)}
              className="mt-5 w-full border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-background"
            >
              Close
            </button>
          </>
        ) : null}
      </Modal>
    </div>
  );
}
