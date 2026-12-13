import { Router } from "express";

import { authenticate } from "./auth.js";
import type { Store } from "./store.js";

export function bookingRouter(store: Store, secret: string) {
  const router = Router();

  router.use(authenticate(store, secret));

  router.get("/", async (_req, res) => {
    const userId = res.locals.user.id;

    const bookings = await store.listBookings(userId);

    res.status(200).json(bookings);
  });

  return router;
}
