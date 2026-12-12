import 'dotenv/config';
import { createApp } from './app.js';
import { connectStore } from './prisma-store.js';

const port = Number(process.env.PORT ?? 8000);
const url = process.env.DATABASE_URL;
const secret = process.env.JWT_SECRET;
if (!url || !secret || Buffer.byteLength(secret) < 32) {
  throw new Error('DATABASE_URL and JWT_SECRET (at least 32 bytes) are required');
}
const { store, close } = connectStore(url);
const app = createApp({ store, jwtSecret: secret, origin:process.env.FRONTEND_ORIGIN });
const server = app.listen(port, '127.0.0.1', () => {
  console.log(`Ticketly API running at http://127.0.0.1:${port}`);
});
for (const signal of ['SIGINT','SIGTERM'] as const) {
  process.once(signal, () => server.close(() => { void close().finally(() => process.exit(0)); }));
}
