import { HttpError } from "./http.js";
import type { EventRecord } from "./store.js";

const MAX_DATABASE_INTEGER = 2147483647;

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

  if (total > MAX_DATABASE_INTEGER) {
    throw new HttpError(
      400,
      "PRICE_OVERFLOW",
      "Booking total exceeds supported range",
    );
  }

  return total;
}

export function calculateSeatAddition(
  availableSeats: number,
  seats: number,
): number {
  if (!Number.isInteger(seats) || seats < 1) {
    throw new HttpError(
      400,
      "INVALID_QUANTITY",
      "Seat quantity must be a positive integer",
    );
  }

  const total = availableSeats + seats;

  if (total > MAX_DATABASE_INTEGER) {
    throw new HttpError(
      400,
      "INVENTORY_OVERFLOW",
      "Available seats exceed supported range",
    );
  }

  return total;
}
