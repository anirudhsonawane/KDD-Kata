import "dotenv/config";

import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { connectStore } from "../src/prisma-store.js";
import { withTestDatabase } from "./helpers/database.js";

describe("Booking with PostgreSQL", () => {
  it("persists a confirmed booking and deducts event inventory", async () => {
    const url = process.env.TEST_DATABASE_URL;

    if (!url || new URL(url).pathname !== "/ticketly_test") {
      throw new Error("Use ticketly_test only");
    }

    const unique = randomUUID();

    const adminEmail = `admin-${unique}@example.test`;
    const customerEmail = `customer-${unique}@example.test`;

    const eventCode = `BOOKING-${unique}`.toUpperCase();

    const password = "test-password-123";

    const { store, close } = connectStore(url);

    const api = request(
      createApp({
        store,
        jwtSecret: "integration-test-secret-with-at-least-32-bytes",
      }),
    );

    try {
      const adminRegistration = await api.post("/api/auth/register").send({
        name: "Test Administrator",
        email: adminEmail,
        password,
      });

      expect(adminRegistration.status).toBe(201);

      await withTestDatabase(async (client) => {
        await client.query(`UPDATE users SET role = 'ADMIN' WHERE email = $1`, [
          adminEmail,
        ]);
      });

      const adminLogin = await api.post("/api/auth/login").send({
        email: adminEmail,
        password,
      });

      expect(adminLogin.status).toBe(200);

      const adminAuthorization = `Bearer ${adminLogin.body.token}`;

      const customerRegistration = await api.post("/api/auth/register").send({
        name: "Test Customer",
        email: customerEmail,
        password,
      });

      expect(customerRegistration.status).toBe(201);

      const customerId = customerRegistration.body.user.id;

      const customerLogin = await api.post("/api/auth/login").send({
        email: customerEmail,
        password,
      });

      expect(customerLogin.status).toBe(200);

      const customerAuthorization = `Bearer ${customerLogin.body.token}`;

      const event = await api
        .post("/api/events")
        .set("Authorization", adminAuthorization)
        .send({
          eventCode,
          name: `Booking Test ${unique}`,
          venue: "Pune",
          category: "Music",
          startsAt: new Date(Date.now() + 86400000).toISOString(),
          ticketPricePaise: 50000,
          availableSeats: 10,
        });

      expect(event.status).toBe(201);

      const eventId = event.body.id;

      const booking = await api
        .post(`/api/events/${eventId}/book`)
        .set("Authorization", customerAuthorization)
        .send({
          tickets: 3,
        });

      expect(booking.status).toBe(201);

      expect(booking.body).toMatchObject({
        eventId,
        userId: customerId,
        tickets: 3,
        totalPricePaise: 150000,
        status: "CONFIRMED",
      });

      await withTestDatabase(async (client) => {
        const storedBooking = await client.query(
          `SELECT *
           FROM bookings
           WHERE id = $1`,
          [booking.body.id],
        );

        expect(storedBooking.rowCount).toBe(1);

        expect(storedBooking.rows[0]).toMatchObject({
          eventId,
          userId: customerId,
          tickets: 3,
          totalPricePaise: 150000,
          status: "CONFIRMED",
        });

        const storedEvent = await client.query(
          `SELECT "availableSeats"
           FROM events
           WHERE id = $1`,
          [eventId],
        );

        expect(storedEvent.rowCount).toBe(1);

        expect(storedEvent.rows[0].availableSeats).toBe(7);
      });
    } finally {
      try {
        await withTestDatabase(async (client) => {
          await client.query(
            `DELETE FROM bookings
             WHERE "eventId" IN (
               SELECT id
               FROM events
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
            [adminEmail, customerEmail],
          );
        });
      } finally {
        await close();
      }
    }
  });
});
