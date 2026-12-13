import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "./generated/prisma/client.js";
import type { Prisma } from "./generated/prisma/client.js";

import type { BookingRecord, EventRecord, Store } from "./store.js";

import { eventWhere } from "./event-query.js";

import {
  calculateBookingTotal,
  calculateSeatAddition,
  calculateCancellationInventory,
} from "./booking.js";

import { HttpError } from "./http.js";

async function lockEvent(
  tx: Prisma.TransactionClient,
  eventId: string,
): Promise<EventRecord> {
  const [event] = await tx.$queryRaw<EventRecord[]>`
    SELECT *
    FROM "events"
    WHERE "id" = ${eventId}::uuid
    FOR UPDATE
  `;

  if (!event) {
    throw new HttpError(404, "EVENT_NOT_FOUND", "Event not found");
  }

  return event;
}

async function findOwnedBooking(
  tx: Prisma.TransactionClient,
  bookingId: string,
  userId: string,
): Promise<BookingRecord> {
  const booking = await tx.booking.findFirst({
    where: {
      id: bookingId,
      userId,
    },
  });

  if (!booking) {
    throw new HttpError(404, "BOOKING_NOT_FOUND", "Booking not found");
  }

  return booking;
}

export function connectStore(connectionString: string) {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
    }),
  });

  const store: Store = {
    findUserByEmail: (email) =>
      prisma.user.findUnique({
        where: { email },
      }),

    findUserById: (id) =>
      prisma.user.findUnique({
        where: { id },
      }),

    createUser: (data) =>
      prisma.user.create({
        data,
      }),

    createEvent: (data) =>
      prisma.event.create({
        data,
      }),

    updateEvent: (id, data) =>
      prisma.$transaction(
        async (tx) => {
          const current = await lockEvent(tx, id);

          if (current.availableSeats !== data.availableSeats) {
            throw new HttpError(
              409,
              "STALE_INVENTORY",
              "Inventory changed. Refresh the event before editing.",
            );
          }

          return tx.event.update({
            where: { id },
            data: {
              eventCode: data.eventCode,
              name: data.name,
              venue: data.venue,
              category: data.category,
              startsAt: data.startsAt,
              ticketPricePaise: data.ticketPricePaise,
            },
          });
        },
        {
          isolationLevel: "ReadCommitted",
        },
      ),

    deleteEvent: async (id) => {
      await prisma.event.delete({
        where: { id },
      });
    },

    listEvents: (filter) =>
      prisma.event.findMany({
        where: eventWhere(filter),

        orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      }),

    listBookings: (userId) =>
      prisma.booking.findMany({
        where: {
          userId,
        },

        orderBy: [{ bookedAt: "desc" }, { id: "asc" }],
      }),

    bookEvent: (eventId, userId, tickets, clock) =>
      prisma.$transaction(
        async (tx) => {
          const event = await lockEvent(tx, eventId);

          const bookedAt = clock();

          const totalPricePaise = calculateBookingTotal(
            event,
            tickets,
            bookedAt,
          );

          await tx.event.update({
            where: {
              id: eventId,
            },

            data: {
              availableSeats: {
                decrement: tickets,
              },
            },
          });

          return tx.booking.create({
            data: {
              eventId,
              userId,
              tickets,
              totalPricePaise,
              bookedAt,
            },
          });
        },

        {
          isolationLevel: "ReadCommitted",
        },
      ),

    addSeats: (eventId, seats) =>
      prisma.$transaction(
        async (tx) => {
          const event = await lockEvent(tx, eventId);

          calculateSeatAddition(event.availableSeats, seats);

          return tx.event.update({
            where: {
              id: eventId,
            },

            data: {
              availableSeats: {
                increment: seats,
              },
            },
          });
        },

        {
          isolationLevel: "ReadCommitted",
        },
      ),

    cancelBooking: (bookingId, userId, clock) =>
      prisma.$transaction(
        async (tx) => {
          const existingBooking = await findOwnedBooking(tx, bookingId, userId);

          const event = await lockEvent(tx, existingBooking.eventId);

          // Retrieve the latest booking state after
          // acquiring the shared event inventory lock.
          const booking = await findOwnedBooking(tx, bookingId, userId);

          calculateCancellationInventory(booking, event, clock());

          const updated = await tx.booking.updateMany({
            where: {
              id: bookingId,
              userId,
              status: "CONFIRMED",
            },

            data: {
              status: "CANCELLED",
            },
          });

          if (updated.count !== 1) {
            throw new HttpError(
              409,
              "BOOKING_ALREADY_CANCELLED",
              "Booking has already been cancelled",
            );
          }

          await tx.event.update({
            where: {
              id: booking.eventId,
            },

            data: {
              availableSeats: {
                increment: booking.tickets,
              },
            },
          });

          return tx.booking.findUniqueOrThrow({
            where: {
              id: bookingId,
            },
          });
        },

        {
          isolationLevel: "ReadCommitted",
        },
      ),
  };

  return {
    store,

    close: () => prisma.$disconnect(),
  };
}
