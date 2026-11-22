import { adminApiClient } from "./api-client";

export type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled" | "no_show";
export type AppointmentLocationType = "in_studio" | "home_service";

// Null service_id means staff haven't matched this line to a priced catalog
// service yet — requested_service carries the customer's free-text pick
// from the public price list until then.
export type AppointmentServiceLine = {
  id: string;
  appointment_id: string;
  service_id: string | null;
  requested_service: string | null;
  created_at: string;
};

export type Appointment = {
  id: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  // home_service address lives on the customer record, not here.
  location_type: AppointmentLocationType;
  employee_id: string | null;
  appointment_date: string;
  status: AppointmentStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
  services: AppointmentServiceLine[];
};

export function listAppointments(filters?: {
  employeeId?: string;
  status?: AppointmentStatus;
}): Promise<Appointment[]> {
  return adminApiClient<Appointment[]>("/api/appointments/list", {
    method: "POST",
    body: filters ?? {},
  });
}

export type PagedResult<T> = { items: T[]; total: number };

export type ListAppointmentsPagedInput = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: AppointmentStatus;
  locationType?: AppointmentLocationType;
};

// Backend-paginated/filtered — avoids pulling the whole table into the
// browser for a search/filter the database can do far more cheaply.
export function listAppointmentsPaged(
  input: ListAppointmentsPagedInput,
): Promise<PagedResult<Appointment>> {
  return adminApiClient<PagedResult<Appointment>>("/api/appointments/list-paged", {
    method: "POST",
    body: input,
  });
}

export type AppointmentStats = {
  today: number;
  upcoming: number;
  completed: number;
  cancelled: number;
};

export function getAppointmentStats(): Promise<AppointmentStats> {
  return adminApiClient<AppointmentStats>("/api/appointments/stats", { method: "POST" });
}

export type AppointmentServiceInput = {
  serviceId?: string | null;
  requestedService?: string | null;
};

export type CreateAppointmentInput = {
  customerId?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  services: AppointmentServiceInput[];
  locationType?: AppointmentLocationType;
  employeeId?: string | null;
  appointmentDate: string;
  notes?: string | null;
};

export function createAppointment(input: CreateAppointmentInput): Promise<Appointment> {
  return adminApiClient<Appointment>("/api/appointments/create", {
    method: "POST",
    body: input,
  });
}

export type UpdateAppointmentInput = Partial<{
  services: AppointmentServiceInput[];
  employeeId: string | null;
  appointmentDate: string;
  status: AppointmentStatus;
  notes: string | null;
}>;

export function updateAppointment(
  id: string,
  input: UpdateAppointmentInput,
): Promise<Appointment> {
  return adminApiClient<Appointment>("/api/appointments/update", {
    method: "POST",
    body: { id, ...input },
  });
}

export function deleteAppointment(id: string): Promise<void> {
  return adminApiClient<void>("/api/appointments/delete", { method: "POST", body: { id } });
}
