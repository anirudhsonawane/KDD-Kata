import { HttpError } from "./http.js";
import type { EventRecord } from "./store.js";

export function calculateBookingTotal(
  event: EventRecord,
  tickets: number,
  now: Date,
): number {
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw new HttpError(
      400,
      "INVALID_QUANTITY",
      "Ticket quantity must be a positive integer",
    );
  }

  if (event.startsAt <= now) {
    throw new HttpError(409, "EVENT_STARTED", "Event has already started");
  }

  if (tickets > event.availableSeats) {
    throw new HttpError(
      409,
      "INSUFFICIENT_SEATS",
      "Not enough available seats",
    );
  }

  const total = event.ticketPricePaise * tickets;

  if (total > 2147483647) {
    throw new HttpError(
      400,
      "PRICE_OVERFLOW",
      "Booking total exceeds supported range",
    );
  }

  return total;
}
