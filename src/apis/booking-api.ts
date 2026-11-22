import { apiClient } from "./api-client";

export type BookingLocationType = "in_studio" | "home_service";

export type CreateBookingInput = {
  name: string;
  phone: string;
  email?: string;
  requestedServices: string[];
  locationType: BookingLocationType;
  serviceAddress?: string;
  lat?: number;
  lng?: number;
  appointmentDate: string;
  notes?: string;
};

export type BookingResult = {
  id: string;
  status: string;
};

// Public endpoint — no auth. Any site visitor can submit a booking request.
export function createBooking(input: CreateBookingInput): Promise<BookingResult> {
  return apiClient<BookingResult>("/api/booking/create", {
    method: "POST",
    body: input,
  });
}
