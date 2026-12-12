import "dotenv/config";
import pg from "pg";
import { describe, expect, it } from "vitest";

describe("Database schema", () => {
  it("contains the users table", async () => {
    const connectionString = process.env.TEST_DATABASE_URL;

    if (!connectionString) {
      throw new Error("TEST_DATABASE_URL is not configured");
    }

    const client = new pg.Client({
      connectionString,
    });

    await client.connect();

    try {
      const result = await client.query(`
        SELECT EXISTS (
          SELECT 1
          FROM information_schema.tables
          WHERE table_schema = 'public'
          AND table_name = 'users'
        ) AS present;
      `);

      expect(result.rows[0].present).toBe(true);
    } finally {
      await client.end();
    }
  });
});
