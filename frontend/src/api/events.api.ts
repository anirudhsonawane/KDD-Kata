import { apiRequest } from "./client";

import type { Event } from "../types/event.types";
import type { Booking } from "../types/booking.types";

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPricePaise?: number;
  maxPricePaise?: number;
}

export function listEvents(
  token: string,
  signal?: AbortSignal,
): Promise<Event[]> {
  return apiRequest<Event[]>("/api/events", {
    token,
    signal,
  });
}

export function searchEvents(
  filters: EventFilters,
  token: string,
  signal?: AbortSignal,
): Promise<Event[]> {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (typeof value === "string") {
      const normalized = value.trim();

      if (normalized) {
        params.set(key, normalized);
      }
    } else if (typeof value === "number") {
      params.set(key, String(value));
    }
  }

  const query = params.toString();

  return apiRequest<Event[]>(`/api/events/search${query ? `?${query}` : ""}`, {
    token,
    signal,
  });
}

export function bookTickets(
  eventId: string,
  tickets: number,
  token: string,
  signal?: AbortSignal,
): Promise<Booking> {
  return apiRequest<Booking>(
    `/api/events/${encodeURIComponent(eventId)}/book`,
    {
      method: "POST",
      token,
      body: { tickets },
      signal,
    },
  );
}
