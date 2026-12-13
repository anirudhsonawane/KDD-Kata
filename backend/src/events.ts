import { Router } from "express";
import { z } from "zod";

import { authenticate, requireAdmin } from "./auth.js";
import { HttpError, isDatabaseError } from "./http.js";
import { parseEventFilters } from "./event-filters.js";

import type { Store } from "./store.js";

const money = z.number().int().min(0).max(2147483647);

const eventInput = z.object({
  eventCode: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .transform((value) => value.toUpperCase()),

  name: z.string().trim().min(1).max(200),

  venue: z.string().trim().min(1).max(200),

  category: z.string().trim().min(1).max(100),

  startsAt: z.iso
    .datetime({ offset: true })
    .transform((value) => new Date(value)),

  ticketPricePaise: money,

  availableSeats: money,
});

const idSchema = z.uuid();

const bookingInput = z
  .object({
    tickets: z.number().int().min(1).max(2147483647),
  })
  .strict();

const seatAdditionInput = z
  .object({
    seats: z.number().int().min(1).max(2147483647),
  })
  .strict();

function eventError(error: unknown): never {
  if (isDatabaseError(error, "P2002")) {
    throw new HttpError(409, "EVENT_CODE_EXISTS", "Event code already exists");
  }

  if (isDatabaseError(error, "P2025")) {
    throw new HttpError(404, "EVENT_NOT_FOUND", "Event not found");
  }

  if (isDatabaseError(error, "P2003")) {
    throw new HttpError(
      409,
      "EVENT_HAS_BOOKINGS",
      "Event has existing bookings",
    );
  }

  throw error;
}

export function eventRouter(store: Store, secret: string, clock: () => Date) {
  const router = Router();

  router.use(authenticate(store, secret));

  // List upcoming events
  router.get("/", async (_req, res) => {
    const events = await store.listEvents({
      now: clock(),
    });

    res.json(events);
  });

  // Search and filter events
  router.get("/search", async (req, res) => {
    const filters = parseEventFilters(req.query, clock());

    const events = await store.listEvents(filters);

    res.json(events);
  });

  // Book tickets
  router.post("/:id/book", async (req, res) => {
    const eventId = idSchema.parse(req.params.id);

    const { tickets } = bookingInput.parse(req.body);

    const booking = await store.bookEvent(
      eventId,
      res.locals.user.id,
      tickets,
      clock,
    );

    res.status(201).json(booking);
  });

  // Add available seats
  router.post("/:id/add-seats", requireAdmin, async (req, res) => {
    const eventId = idSchema.parse(req.params.id);

    const { seats } = seatAdditionInput.parse(req.body);

    const event = await store.addSeats(eventId, seats);

    res.status(200).json(event);
  });

  // Create an event
  router.post("/", requireAdmin, async (req, res) => {
    const data = eventInput.parse(req.body);

    try {
      const event = await store.createEvent(data);

      res.status(201).json(event);
    } catch (error) {
      eventError(error);
    }
  });

  // Update an event
  router.put("/:id", requireAdmin, async (req, res) => {
    const id = idSchema.parse(req.params.id);

    const data = eventInput.parse(req.body);

    try {
      const event = await store.updateEvent(id, data);

      res.json(event);
    } catch (error) {
      eventError(error);
    }
  });

  // Delete an event
  router.delete("/:id", requireAdmin, async (req, res) => {
    const id = idSchema.parse(req.params.id);

    try {
      await store.deleteEvent(id);

      res.status(204).end();
    } catch (error) {
      eventError(error);
    }
  });

  return router;
}
