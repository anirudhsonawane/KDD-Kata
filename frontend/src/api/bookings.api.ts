import { apiRequest } from "./client";

import type { Booking } from "../types/booking.types";

export function listBookings(
  token: string,
  signal?: AbortSignal,
): Promise<Booking[]> {
  return apiRequest<Booking[]>("/api/bookings", {
    token,
    signal,
  });
}

export function cancelBooking(
  bookingId: string,
  token: string,
  signal?: AbortSignal,
): Promise<Booking> {
  return apiRequest<Booking>(
    `/api/bookings/${encodeURIComponent(bookingId)}/cancel`,
    {
      method: "POST",
      token,
      signal,
    },
  );
}
