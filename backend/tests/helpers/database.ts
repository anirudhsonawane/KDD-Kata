import "dotenv/config";
import pg from "pg";

export async function connectTestDatabase() {
  const connectionString = process.env.TEST_DATABASE_URL;

  if (!connectionString) {
    throw new Error("TEST_DATABASE_URL is not configured");
  }

  const client = new pg.Client({
    connectionString,
  });

  await client.connect();

  try {
    const result = await client.query("SELECT current_database() AS name");

    if (result.rows[0].name !== "ticketly_test") {
      throw new Error("Tests must use the ticketly_test database");
    }

    return client;
  } catch (error) {
    await client.end();
    throw error;
  }
}

export async function withTestDatabase<T>(
  callback: (client: pg.Client) => Promise<T>,
): Promise<T> {
  const client = await connectTestDatabase();

  try {
    return await callback(client);
  } finally {
    await client.end();
  }
}
