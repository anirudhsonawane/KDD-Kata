import "dotenv/config";

import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";

import { connectStore } from "../src/prisma-store.js";
import { HttpError } from "../src/http.js";
import { withTestDatabase } from "./helpers/database.js";

const clock = () => new Date();

async function createFixture(availableSeats: number) {
  const url = process.env.TEST_DATABASE_URL;

  if (!url || new URL(url).pathname !== "/ticketly_test") {
    throw new Error("Use ticketly_test only");
  }

  const unique = randomUUID();

  const eventCode = `CONCURRENCY-${unique}`.toUpperCase();

  const firstEmail = `first-${unique}@example.test`;
  const secondEmail = `second-${unique}@example.test`;

  const { store, close } = connectStore(url);

  async function cleanup() {
    try {
      await withTestDatabase(async (client) => {
        await client.query(
          `DELETE FROM bookings
           WHERE "eventId" IN (
             SELECT id FROM events
             WHERE "eventCode" = $1
           )`,
          [eventCode],
        );

        await client.query(
          `DELETE FROM events
           WHERE "eventCode" = $1`,
          [eventCode],
        );

        await client.query(
          `DELETE FROM users
           WHERE email IN ($1, $2)`,
          [firstEmail, secondEmail],
        );
      });
    } finally {
      await close();
    }
  }

  try {
    const firstCustomer = await store.createUser({
      name: "First Customer",
      email: firstEmail,
      passwordHash: "unused-test-password-hash",
    });

    const secondCustomer = await store.createUser({
      name: "Second Customer",
      email: secondEmail,
      passwordHash: "unused-test-password-hash",
    });

    const event = await store.createEvent({
      eventCode,
      name: "Concurrency Test Event",
      venue: "Pune",
      category: "Music",
      startsAt: new Date(Date.now() + 86400000),
      ticketPricePaise: 50000,
      availableSeats,
    });

    return {
      store,
      event,
      firstCustomer,
      secondCustomer,
      cleanup,
    };
  } catch (error) {
    await cleanup();
    throw error;
  }
}

async function readInventory(eventId: string) {
  return withTestDatabase(async (client) => {
    const result = await client.query(
      `SELECT "availableSeats"
       FROM events
       WHERE id = $1`,
      [eventId],
    );

    expect(result.rowCount).toBe(1);

    return Number(result.rows[0].availableSeats);
  });
}

async function countBookings(eventId: string) {
  return withTestDatabase(async (client) => {
    const result = await client.query(
      `SELECT COUNT(*)::int AS count
       FROM bookings
       WHERE "eventId" = $1`,
      [eventId],
    );

    return Number(result.rows[0].count);
  });
}

describe("Booking concurrency and transactional integrity", () => {
  it("prevents overselling when two customers compete for the last seat", async () => {
    const fixture = await createFixture(1);

    const { store, event, firstCustomer, secondCustomer } = fixture;

    try {
      const results = await Promise.allSettled([
        store.bookEvent(event.id, firstCustomer.id, 1, clock),

        store.bookEvent(event.id, secondCustomer.id, 1, clock),
      ]);

      const successful = results.filter(
        (result) => result.status === "fulfilled",
      );

      const rejected = results.filter((result) => result.status === "rejected");

      expect(successful).toHaveLength(1);
      expect(rejected).toHaveLength(1);

      expect(rejected[0]?.reason).toBeInstanceOf(HttpError);

      expect(rejected[0]?.reason.message).toBe("Not enough available seats");

      expect(await readInventory(event.id)).toBe(0);

      expect(await countBookings(event.id)).toBe(1);
    } finally {
      await fixture.cleanup();
    }
  });

  it("preserves inventory during concurrent booking and seat addition", async () => {
    const fixture = await createFixture(20);

    const { store, event, firstCustomer } = fixture;

    try {
      const results = await Promise.allSettled([
        store.bookEvent(event.id, firstCustomer.id, 5, clock),

        store.addSeats(event.id, 10),
      ]);

      expect(results.map((result) => result.status)).toEqual([
        "fulfilled",
        "fulfilled",
      ]);

      expect(await readInventory(event.id)).toBe(25);

      expect(await countBookings(event.id)).toBe(1);
    } finally {
      await fixture.cleanup();
    }
  });

  it("prevents lost updates during concurrent seat additions", async () => {
    const fixture = await createFixture(10);

    const { store, event } = fixture;

    try {
      const results = await Promise.allSettled([
        store.addSeats(event.id, 5),
        store.addSeats(event.id, 7),
        store.addSeats(event.id, 3),
      ]);

      expect(results.map((result) => result.status)).toEqual([
        "fulfilled",
        "fulfilled",
        "fulfilled",
      ]);

      expect(await readInventory(event.id)).toBe(25);

      expect(await countBookings(event.id)).toBe(0);
    } finally {
      await fixture.cleanup();
    }
  });

  it("rolls back seat deduction when booking creation fails", async () => {
    const fixture = await createFixture(10);

    const { store, event } = fixture;

    try {
      const nonexistentUserId = randomUUID();

      await expect(
        store.bookEvent(event.id, nonexistentUserId, 3, clock),
      ).rejects.toMatchObject({
        code: "P2003",
      });

      expect(await readInventory(event.id)).toBe(10);

      expect(await countBookings(event.id)).toBe(0);
    } finally {
      await fixture.cleanup();
    }
  });

  it("rejects inventory overflow without changing available seats", async () => {
    const fixture = await createFixture(2147483647);

    const { store, event } = fixture;

    try {
      await expect(store.addSeats(event.id, 1)).rejects.toBeInstanceOf(
        HttpError,
      );

      expect(await readInventory(event.id)).toBe(2147483647);

      expect(await countBookings(event.id)).toBe(0);
    } finally {
      await fixture.cleanup();
    }
  });
});

describe("Administrator inventory concurrency", () => {
  function editData(event: Awaited<ReturnType<typeof createFixture>>["event"]) {
    return {
      eventCode: event.eventCode,
      name: "Updated event name",
      venue: event.venue,
      category: event.category,
      startsAt: event.startsAt,
      ticketPricePaise: event.ticketPricePaise,
      availableSeats: event.availableSeats,
    };
  }

  it("rejects stale event edits after a customer booking", async () => {
    const fixture = await createFixture(10);
    const { store, event, firstCustomer } = fixture;

    try {
      await store.bookEvent(
        event.id, firstCustomer.id, 3, clock,
      );

      await expect(
        store.updateEvent(event.id, editData(event)),
      ).rejects.toMatchObject({
        code: "STALE_INVENTORY",
      });

      expect(await readInventory(event.id)).toBe(7);
      expect(await countBookings(event.id)).toBe(1);
    } finally {
      await fixture.cleanup();
    }
  });

  it("never loses inventory during concurrent booking and event editing", async () => {
    const fixture = await createFixture(10);
    const { store, event, firstCustomer } = fixture;

    try {
      const [booking, edit] = await Promise.allSettled([
        store.bookEvent(
          event.id, firstCustomer.id, 3, clock,
        ),
        store.updateEvent(event.id, editData(event)),
      ]);

      expect(booking.status).toBe("fulfilled");

      if (edit.status === "rejected") {
        expect(edit.reason).toMatchObject({
          code: "STALE_INVENTORY",
        });
      }

      expect(await readInventory(event.id)).toBe(7);
      expect(await countBookings(event.id)).toBe(1);
    } finally {
      await fixture.cleanup();
    }
  });

  it("preserves new inventory when an administrator submits a stale edit", async () => {
    const fixture = await createFixture(10);
    const { store, event } = fixture;

    try {
      await store.addSeats(event.id, 5);

      await expect(
        store.updateEvent(event.id, editData(event)),
      ).rejects.toMatchObject({
        code: "STALE_INVENTORY",
      });

      expect(await readInventory(event.id)).toBe(15);
    } finally {
      await fixture.cleanup();
    }
  });

  it("allows metadata updates with current inventory", async () => {
    const fixture = await createFixture(10);
    const { store, event } = fixture;

    try {
      const updated = await store.updateEvent(
        event.id, editData(event),
      );

      expect(updated.name).toBe("Updated event name");
      expect(await readInventory(event.id)).toBe(10);
    } finally {
      await fixture.cleanup();
    }
  });
});
