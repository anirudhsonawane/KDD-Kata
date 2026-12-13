import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import pg from "pg";

import { createApp } from "../dist/app.js";
import { connectStore } from "../dist/prisma-store.js";

config({
  path: fileURLToPath(new URL("../.env", import.meta.url)),
});

const url = process.env.TEST_DATABASE_URL;

if (!url || new URL(url).pathname !== "/ticketly_test") {
  throw new Error("E2E tests must use ticketly_test.");
}

const client = new pg.Client({
  connectionString: url,
});

await client.connect();

try {
  const result = await client.query(
    "SELECT current_database() AS name",
  );

  if (result.rows[0]?.name !== "ticketly_test") {
    throw new Error("Unsafe database connection.");
  }

  const [command, runId] = process.argv.slice(2);

  if (command === "serve") {
    const { store, close } = connectStore(url);

    const app = createApp({
      store,
      jwtSecret: randomBytes(48).toString("hex"),
      origin: "http://127.0.0.1:5174",
    });

    const server = app.listen(8001, "127.0.0.1", () => {
      console.log("Isolated Ticketly E2E API ready on port 8001");
    });

    for (const signal of ["SIGINT", "SIGTERM"]) {
      process.once(signal, () => {
        server.close(() => {
          void close().finally(() => process.exit(0));
        });
      });
    }
  } else {
    if (
      !runId ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(runId)
    ) {
      throw new Error("A valid unique test run ID is required.");
    }

    const adminEmail = `e2e-admin-${runId}@example.test`;
    const customerEmail = `e2e-customer-${runId}@example.test`;
    const eventCode = `E2E-${runId.toUpperCase()}`;

    if (command === "promote") {
      const promoted = await client.query(
        `UPDATE users
         SET role = 'ADMIN'
         WHERE email = $1`,
        [adminEmail],
      );

      if (promoted.rowCount !== 1) {
        throw new Error("E2E administrator does not exist.");
      }
    } else if (command === "cleanup") {
      await client.query("BEGIN");

      try {
        await client.query(
          `DELETE FROM bookings
           WHERE "eventId" IN (
             SELECT id FROM events WHERE "eventCode" = $1
           )
           OR "userId" IN (
             SELECT id FROM users WHERE email IN ($2, $3)
           )`,
          [eventCode, adminEmail, customerEmail],
        );

        await client.query(
          `DELETE FROM events WHERE "eventCode" = $1`,
          [eventCode],
        );

        await client.query(
          `DELETE FROM users WHERE email IN ($1, $2)`,
          [adminEmail, customerEmail],
        );

        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    } else {
      throw new Error("Unknown E2E fixture command.");
    }
  }
} finally {
  await client.end();
}
