import { describe, expect, it } from "vitest";
import { withTestDatabase } from "./helpers/database.js";

describe("Database schema", () => {
  it("contains the users table", async () => {
    await withTestDatabase(async (client) => {
      const result = await client.query(`
        SELECT EXISTS (
          SELECT 1
          FROM information_schema.tables
          WHERE table_schema = 'public'
          AND table_name = 'users'
        ) AS present;
      `);

      expect(result.rows[0].present).toBe(true);
    });
  });
});
