import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { withTestDatabase } from "./helpers/database.js";

describe("Event database schema", () => {
  it("contains the events table", async () => {
    await withTestDatabase(async (client) => {
      const result = await client.query(`
        SELECT EXISTS (
          SELECT 1
          FROM information_schema.tables
          WHERE table_schema = 'public'
          AND table_name = 'events'
        ) AS present;
      `);

      expect(result.rows[0].present).toBe(true);
    });
  });

  it("rejects duplicate event codes", async () => {
    await withTestDatabase(async (client) => {
      await client.query("BEGIN");

      try {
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
        await client.query("ROLLBACK");
      }
    });
  });
});
