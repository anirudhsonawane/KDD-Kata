import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "./generated/prisma/client.js";
import type { Prisma } from "./generated/prisma/client.js";

import type { EventRecord, Store } from "./store.js";

import { eventWhere } from "./event-query.js";

import { calculateBookingTotal, calculateSeatAddition } from "./booking.js";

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
      prisma.event.update({
        where: { id },
        data,
      }),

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
  };

  return {
    store,

    close: () => prisma.$disconnect(),
  };
}
