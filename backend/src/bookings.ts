import { Router } from "express";
import { z } from "zod";

import { authenticate } from "./auth.js";

import type { Store } from "./store.js";

const idSchema = z.uuid();

export function bookingRouter(store: Store, secret: string, clock: () => Date) {
  const router = Router();

  router.use(authenticate(store, secret));

  // Retrieve authenticated user's booking history
  router.get("/", async (_req, res) => {
    const userId = res.locals.user.id;

    const bookings = await store.listBookings(userId);

    res.status(200).json(bookings);
  });

  // Cancel an existing booking
  router.post("/:id/cancel", async (req, res) => {
    const bookingId = idSchema.parse(req.params.id);

    const userId = res.locals.user.id;

    const booking = await store.cancelBooking(bookingId, userId, clock);

    res.status(200).json(booking);
  });

  return router;
}
