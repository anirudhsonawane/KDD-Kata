import "dotenv/config";

import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { connectStore } from "../src/prisma-store.js";
import { HttpError } from "../src/http.js";
import { withTestDatabase } from "./helpers/database.js";

const clock = () => new Date();

const MAX_DATABASE_INTEGER = 2147483647;

const password = "test-password-123";

async function createFixture(availableSeats = 10) {
  const url = process.env.TEST_DATABASE_URL;

  if (!url || new URL(url).pathname !== "/ticketly_test") {
    throw new Error("Use ticketly_test only");
  }

  const unique = randomUUID();

  const eventCode = `CANCEL-${unique}`.toUpperCase();

  const firstEmail = `first-${unique}@example.test`;

  const secondEmail = `second-${unique}@example.test`;

  const { store, close } = connectStore(url);

  const api = request(
    createApp({
      store,
      jwtSecret: "integration-test-secret-with-at-least-32-bytes",
      clock,
    }),
  );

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

  async function register(name: string, email: string) {
    const response = await api.post("/api/auth/register").send({
      name,
      email,
      password,
    });

    expect(response.status).toBe(201);

    return response.body.user;
  }

  async function login(email: string) {
    const response = await api.post("/api/auth/login").send({
      email,
      password,
    });

    expect(response.status).toBe(200);

    return `Bearer ${response.body.token}`;
  }

  try {
    const firstCustomer = await register("First Customer", firstEmail);

    const secondCustomer = await register("Second Customer", secondEmail);

    const event = await store.createEvent({
      eventCode,
      name: "Cancellation Integration Test",
      venue: "Pune",
      category: "Music",
      startsAt: new Date(Date.now() + 86400000),
      ticketPricePaise: 50000,
      availableSeats,
    });

    return {
      store,
      api,
      event,
      firstCustomer,
      secondCustomer,
      firstEmail,
      secondEmail,
      login,
      cleanup,
    };
  } catch (error) {
    await cleanup();
    throw error;
  }
}

async function readState(eventId: string) {
  return withTestDatabase(async (client) => {
    const event = await client.query(
      `SELECT "availableSeats"
       FROM events
       WHERE id = $1`,
      [eventId],
    );

    expect(event.rowCount).toBe(1);

    const bookings = await client.query(
      `SELECT *
       FROM bookings
       WHERE "eventId" = $1`,
      [eventId],
    );

    return {
      availableSeats: Number(event.rows[0].availableSeats),

      bookings: bookings.rows,
    };
  });
}

describe("Cancellation with PostgreSQL", () => {
  it("persists cancellation through the API and restores inventory", async () => {
    const fixture = await createFixture();

    const { store, api, event, firstCustomer, firstEmail } = fixture;

    try {
      const booking = await store.bookEvent(
        event.id,
        firstCustomer.id,
        3,
        clock,
      );

      const authorization = await fixture.login(firstEmail);

      const before = await readState(event.id);

      expect(before.availableSeats).toBe(7);

      const response = await api
        .post(`/api/bookings/${booking.id}/cancel`)
        .set("Authorization", authorization);

      expect(response.status).toBe(200);

      expect(response.body).toMatchObject({
        id: booking.id,
        status: "CANCELLED",
        tickets: 3,
        totalPricePaise: 150000,
      });

      const after = await readState(event.id);

      expect(after.availableSeats).toBe(10);
      expect(after.bookings).toHaveLength(1);

      expect(after.bookings[0]).toMatchObject({
        id: booking.id,
        status: "CANCELLED",
        tickets: 3,
        totalPricePaise: 150000,
      });

      const history = await api
        .get("/api/bookings")
        .set("Authorization", authorization);

      expect(history.status).toBe(200);
      expect(history.body).toHaveLength(1);

      expect(history.body[0]).toMatchObject({
        id: booking.id,
        status: "CANCELLED",
      });
    } finally {
      await fixture.cleanup();
    }
  });

  it("prevents unauthorized cancellation in PostgreSQL", async () => {
    const fixture = await createFixture();

    const { store, api, event, firstCustomer, secondEmail } = fixture;

    try {
      const booking = await store.bookEvent(
        event.id,
        firstCustomer.id,
        3,
        clock,
      );

      const authorization = await fixture.login(secondEmail);

      const before = await readState(event.id);

      const response = await api
        .post(`/api/bookings/${booking.id}/cancel`)
        .set("Authorization", authorization);

      expect(response.status).toBe(404);

      const history = await api
        .get("/api/bookings")
        .set("Authorization", authorization);

      expect(history.status).toBe(200);
      expect(history.body).toEqual([]);

      const after = await readState(event.id);

      expect(after).toEqual(before);
    } finally {
      await fixture.cleanup();
    }
  });

  it("restores inventory only once during concurrent cancellation", async () => {
    const fixture = await createFixture();

    const { store, event, firstCustomer } = fixture;

    try {
      const booking = await store.bookEvent(
        event.id,
        firstCustomer.id,
        3,
        clock,
      );

      const results = await Promise.allSettled([
        store.cancelBooking(booking.id, firstCustomer.id, clock),

        store.cancelBooking(booking.id, firstCustomer.id, clock),
      ]);

      const successful = results.filter(
        (result) => result.status === "fulfilled",
      );

      const rejected = results.filter((result) => result.status === "rejected");

      expect(successful).toHaveLength(1);
      expect(rejected).toHaveLength(1);

      expect(rejected[0]?.reason).toBeInstanceOf(HttpError);

      expect(rejected[0]?.reason.message).toBe(
        "Booking has already been cancelled",
      );

      const state = await readState(event.id);

      expect(state.availableSeats).toBe(10);
      expect(state.bookings).toHaveLength(1);

      expect(state.bookings[0].status).toBe("CANCELLED");
    } finally {
      await fixture.cleanup();
    }
  });

  it("preserves inventory during concurrent booking cancellation and restocking", async () => {
    const fixture = await createFixture();

    const { store, event, firstCustomer, secondCustomer } = fixture;

    try {
      const originalBooking = await store.bookEvent(
        event.id,
        firstCustomer.id,
        3,
        clock,
      );

      const results = await Promise.allSettled([
        store.cancelBooking(originalBooking.id, firstCustomer.id, clock),

        store.bookEvent(event.id, secondCustomer.id, 2, clock),

        store.addSeats(event.id, 4),
      ]);

      expect(results.map((result) => result.status)).toEqual([
        "fulfilled",
        "fulfilled",
        "fulfilled",
      ]);

      const state = await readState(event.id);

      expect(state.availableSeats).toBe(12);
      expect(state.bookings).toHaveLength(2);

      const cancelled = state.bookings.filter(
        (booking) => booking.status === "CANCELLED",
      );

      const confirmed = state.bookings.filter(
        (booking) => booking.status === "CONFIRMED",
      );

      expect(cancelled).toHaveLength(1);
      expect(confirmed).toHaveLength(1);

      expect(cancelled[0].id).toBe(originalBooking.id);

      expect(confirmed[0].tickets).toBe(2);
    } finally {
      await fixture.cleanup();
    }
  });

  it("rolls back booking status when inventory restoration fails", async () => {
    const fixture = await createFixture();

    const { store, event, firstCustomer } = fixture;

    const constraintName = `test_restore_${randomUUID().replace(/-/g, "")}`;

    let constraintCreated = false;

    try {
      const booking = await store.bookEvent(
        event.id,
        firstCustomer.id,
        2,
        clock,
      );

      const before = await readState(event.id);

      expect(before.availableSeats).toBe(8);

      // Restrict only this test event so that the
      // inventory update fails after the booking
      // status has been changed inside the transaction.
      await withTestDatabase(async (client) => {
        await client.query(
          `ALTER TABLE events
           ADD CONSTRAINT "${constraintName}"
           CHECK (
             id <> '${event.id}'::uuid
             OR "availableSeats" <= 8
           ) NOT VALID`,
        );
      });

      constraintCreated = true;

      await expect(
        store.cancelBooking(booking.id, firstCustomer.id, clock),
      ).rejects.toThrow();

      const after = await readState(event.id);

      expect(after).toEqual(before);

      expect(after.availableSeats).toBe(8);

      expect(after.bookings[0].status).toBe("CONFIRMED");

      await withTestDatabase(async (client) => {
        await client.query(
          `ALTER TABLE events
           DROP CONSTRAINT "${constraintName}"`,
        );
      });

      constraintCreated = false;

      // Confirm that removing the injected failure
      // allows the same cancellation to succeed.
      await store.cancelBooking(booking.id, firstCustomer.id, clock);

      const recovered = await readState(event.id);

      expect(recovered.availableSeats).toBe(10);

      expect(recovered.bookings[0].status).toBe("CANCELLED");
    } finally {
      try {
        if (constraintCreated) {
          await withTestDatabase(async (client) => {
            await client.query(
              `ALTER TABLE events
               DROP CONSTRAINT IF EXISTS
               "${constraintName}"`,
            );
          });
        }
      } finally {
        await fixture.cleanup();
      }
    }
  });

  it("preserves booking status when cancellation would overflow inventory", async () => {
    const fixture = await createFixture();

    const { store, event, firstCustomer } = fixture;

    try {
      const booking = await store.bookEvent(
        event.id,
        firstCustomer.id,
        2,
        clock,
      );

      await store.addSeats(event.id, MAX_DATABASE_INTEGER - 8);

      const before = await readState(event.id);

      expect(before.availableSeats).toBe(MAX_DATABASE_INTEGER);

      await expect(
        store.cancelBooking(booking.id, firstCustomer.id, clock),
      ).rejects.toBeInstanceOf(HttpError);

      const after = await readState(event.id);

      expect(after).toEqual(before);

      expect(after.bookings[0].status).toBe("CONFIRMED");
    } finally {
      await fixture.cleanup();
    }
  });

  it("returns booking history newest first and preserves cancelled records", async () => {
    const fixture = await createFixture();

    const { store, event, firstCustomer, secondCustomer } = fixture;

    try {
      const now = Date.now();

      const firstBooking = await store.bookEvent(
        event.id,
        firstCustomer.id,
        1,
        () => new Date(now - 2000),
      );

      const secondBooking = await store.bookEvent(
        event.id,
        firstCustomer.id,
        2,
        () => new Date(now - 1000),
      );

      await store.bookEvent(event.id, secondCustomer.id, 1, clock);

      await store.cancelBooking(secondBooking.id, firstCustomer.id, clock);

      const history = await store.listBookings(firstCustomer.id);

      expect(history).toHaveLength(2);

      expect(history.map((booking) => booking.id)).toEqual([
        secondBooking.id,
        firstBooking.id,
      ]);

      expect(history[0].status).toBe("CANCELLED");

      expect(history[1].status).toBe("CONFIRMED");

      expect(history[0].totalPricePaise).toBe(secondBooking.totalPricePaise);

      expect(history[0].bookedAt).toEqual(secondBooking.bookedAt);
    } finally {
      await fixture.cleanup();
    }
  });
});
