import express from "express";
import cors from "cors";
import helmet from "helmet";

import { authRouter } from "./auth.js";
import { errorHandler, notFound } from "./http.js";
import { eventRouter } from "./events.js";
import { bookingRouter } from "./bookings.js";

import type { Store } from "./store.js";

export function createApp(options: {
  store: Store;
  jwtSecret: string;
  origin?: string;
  clock?: () => Date;
}) {
  const app = express();

  const clock = options.clock ?? (() => new Date());

  app.disable("x-powered-by");

  app.use(helmet());

  app.use(
    cors({
      origin: options.origin ?? "http://localhost:5173",
    }),
  );

  app.use(
    express.json({
      limit: "32kb",
    }),
  );

  app.use("/api/auth", authRouter(options.store, options.jwtSecret));

  app.use("/api/events", eventRouter(options.store, options.jwtSecret, clock));

  app.use(
    "/api/bookings",
    bookingRouter(options.store, options.jwtSecret, clock),
  );

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
