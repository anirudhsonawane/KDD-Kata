import { apiRequest } from "./client";
import type { Event } from "../types/event.types";

export type EventPayload = Pick<
  Event,
  | "eventCode"
  | "name"
  | "venue"
  | "category"
  | "startsAt"
  | "ticketPricePaise"
  | "availableSeats"
>;

export function createEvent(payload: EventPayload, token: string) {
  return apiRequest<Event>("/api/events", {
    method: "POST",
    token,
    body: payload,
  });
}

export function updateEvent(
  id: string,
  payload: EventPayload,
  token: string,
) {
  return apiRequest<Event>(
    `/api/events/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      token,
      body: payload,
    },
  );
}

export function deleteEvent(id: string, token: string) {
  return apiRequest<void>(
    `/api/events/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      token,
    },
  );
}

export function addSeats(id: string, seats: number, token: string) {
  return apiRequest<Event>(
    `/api/events/${encodeURIComponent(id)}/add-seats`,
    {
      method: "POST",
      token,
      body: { seats },
    },
  );
}
