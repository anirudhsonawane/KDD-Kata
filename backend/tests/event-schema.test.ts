import "dotenv/config";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { describe, expect, it } from "vitest";

async function connectTestDatabase() {
  const connectionString = process.env.TEST_DATABASE_URL;

  if (!connectionString) {
    throw new Error("TEST_DATABASE_URL is not configured");
  }

  const client = new pg.Client({
    connectionString,
  });

  await client.connect();

  const result = await client.query("SELECT current_database() AS name");

  if (result.rows[0].name !== "ticketly_test") {
    await client.end();
    throw new Error("Tests must use ticketly_test");
  }

  return client;
}

describe("Event database schema", () => {
  it("contains the events table", async () => {
    const client = await connectTestDatabase();

    try {
      const result = await client.query(`
        SELECT EXISTS (
          SELECT 1
          FROM information_schema.tables
          WHERE table_schema = 'public'
          AND table_name = 'events'
        ) AS present;
      `);

      expect(result.rows[0].present).toBe(true);
    } finally {
      await client.end();
    }
  });

  it("rejects duplicate event codes", async () => {
    const client = await connectTestDatabase();

    try {
      await client.query("BEGIN");

      const eventCode = `TEST-${randomUUID()}`;

      const insertEvent = `
        INSERT INTO events (
          id,
          "eventCode",
          name,
          venue,
          category,
          "startsAt",
          "ticketPricePaise",
          "availableSeats",
          "createdAt",
          "updatedAt"
        )
        VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8, NOW(), NOW()
        );
      `;

      const eventData = [
        eventCode,
        "Winter Music Festival",
        "Mumbai",
        "Music",
        new Date(Date.now() + 86400000),
        50000,
        100,
      ];

      await client.query(insertEvent, [randomUUID(), ...eventData]);

      await expect(
        client.query(insertEvent, [randomUUID(), ...eventData]),
      ).rejects.toMatchObject({
        code: "23505",
      });
    } finally {
      try {
        await client.query("ROLLBACK");
      } finally {
        await client.end();
      }
    }
  });
});
