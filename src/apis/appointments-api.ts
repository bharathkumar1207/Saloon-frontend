import { adminApiClient } from "./api-client";

export type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled" | "no_show";

export type Appointment = {
  id: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  service_id: string;
  employee_id: string | null;
  appointment_date: string;
  status: AppointmentStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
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

export type CreateAppointmentInput = {
  customerId?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  serviceId: string;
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
