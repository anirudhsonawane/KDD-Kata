import { randomUUID } from "node:crypto";

import {
  calculateBookingTotal,
  calculateSeatAddition,
  calculateCancellationInventory,
} from "../../dist/booking.js";

import { HttpError } from "../../dist/http.js";

export const secret = "test-only-secret-at-least-32-characters-long";

export function memoryStore() {
  const users = [];
  const events = [];
  const bookings = [];

  return {
    users,
    events,
    bookings,

    async findUserByEmail(email) {
      return users.find((user) => user.email === email) ?? null;
    },

    async findUserById(id) {
      return users.find((user) => user.id === id) ?? null;
    },

    async createUser(data) {
      if (users.some((user) => user.email === data.email)) {
        throw Object.assign(new Error("duplicate"), { code: "P2002" });
      }

      const user = {
        id: randomUUID(),
        role: "CUSTOMER",
        ...data,
      };

      users.push(user);

      return user;
    },

    async createEvent(data) {
      if (events.some((event) => event.eventCode === data.eventCode)) {
        throw Object.assign(new Error("duplicate"), { code: "P2002" });
      }

      const event = {
        id: randomUUID(),
        createdAt: new Date(),
        updatedAt: new Date(),
        ...data,
      };

      events.push(event);

      return event;
    },

    async updateEvent(id, data) {
      const event = events.find((event) => event.id === id);

      if (!event) {
        throw Object.assign(new Error("missing"), { code: "P2025" });
      }

      if (
        events.some(
          (event) => event.id !== id && event.eventCode === data.eventCode,
        )
      ) {
        throw Object.assign(new Error("duplicate"), { code: "P2002" });
      }

      if (event.availableSeats !== data.availableSeats) {
        throw new HttpError(
          409,
          "STALE_INVENTORY",
          "Inventory changed. Refresh the event before editing.",
        );
      }

      Object.assign(event, data, {
        updatedAt: new Date(),
      });

      return event;
    },

    async deleteEvent(id) {
      const index = events.findIndex((event) => event.id === id);

      if (index < 0) {
        throw Object.assign(new Error("missing"), { code: "P2025" });
      }

      events.splice(index, 1);
    },

    async bookEvent(eventId, userId, tickets, clock) {
      const event = events.find((event) => event.id === eventId);

      if (!event) {
        throw new HttpError(404, "EVENT_NOT_FOUND", "Event not found");
      }

      const bookedAt = clock();

      const totalPricePaise = calculateBookingTotal(event, tickets, bookedAt);

      const booking = {
        id: randomUUID(),
        eventId,
        userId,
        tickets,
        totalPricePaise,
        status: "CONFIRMED",
        bookedAt,
      };

      event.availableSeats -= tickets;
      event.updatedAt = bookedAt;

      bookings.push(booking);

      return booking;
    },

    async listBookings(userId) {
      return bookings
        .filter((booking) => booking.userId === userId)
        .sort((a, b) => b.bookedAt - a.bookedAt || a.id.localeCompare(b.id));
    },

    async cancelBooking(bookingId, userId, clock) {
      const booking = bookings.find(
        (booking) => booking.id === bookingId && booking.userId === userId,
      );

      if (!booking) {
        throw new HttpError(404, "BOOKING_NOT_FOUND", "Booking not found");
      }

      const event = events.find((event) => event.id === booking.eventId);

      if (!event) {
        throw new HttpError(404, "EVENT_NOT_FOUND", "Event not found");
      }

      const now = clock();

      const availableSeats = calculateCancellationInventory(
        booking,
        event,
        now,
      );

      booking.status = "CANCELLED";

      event.availableSeats = availableSeats;
      event.updatedAt = now;

      return booking;
    },

    async addSeats(eventId, seats) {
      const event = events.find((event) => event.id === eventId);

      if (!event) {
        throw new HttpError(404, "EVENT_NOT_FOUND", "Event not found");
      }

      event.availableSeats = calculateSeatAddition(event.availableSeats, seats);

      event.updatedAt = new Date();

      return event;
    },

    async listEvents(filter) {
      return events
        .filter(
          (event) =>
            event.startsAt > filter.now &&
            (!filter.name ||
              event.name.toLowerCase().includes(filter.name.toLowerCase())) &&
            (!filter.venue ||
              event.venue.toLowerCase().includes(filter.venue.toLowerCase())) &&
            (!filter.category ||
              event.category.toLowerCase() === filter.category.toLowerCase()) &&
            (!filter.from || event.startsAt >= filter.from) &&
            (!filter.to || event.startsAt <= filter.to) &&
            (filter.minPricePaise === undefined ||
              event.ticketPricePaise >= filter.minPricePaise) &&
            (filter.maxPricePaise === undefined ||
              event.ticketPricePaise <= filter.maxPricePaise),
        )
        .sort((a, b) => a.startsAt - b.startsAt || a.id.localeCompare(b.id));
    },
  };
}
