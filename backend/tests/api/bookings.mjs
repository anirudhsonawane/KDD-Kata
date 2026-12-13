import assert from "node:assert/strict";
import { test } from "node:test";

import { setup, eventData } from "./event-fixtures.mjs";

test("customer can book tickets and available seats are reduced", async () => {
  const { api, admin, customer } = setup();

  const event = await api
    .post("/api/events")
    .set("Authorization", admin)
    .send(eventData);

  assert.equal(event.status, 201);

  const booking = await api
    .post(`/api/events/${event.body.id}/book`)
    .set("Authorization", customer)
    .send({ tickets: 2 });

  assert.equal(booking.status, 201);
  assert.equal(booking.body.eventId, event.body.id);
  assert.equal(booking.body.tickets, 2);
  assert.equal(booking.body.totalPricePaise, 100000);
  assert.equal(booking.body.status, "CONFIRMED");

  const events = await api.get("/api/events").set("Authorization", customer);

  assert.equal(events.status, 200);

  const updatedEvent = events.body.find((item) => item.id === event.body.id);

  assert.ok(updatedEvent);
  assert.equal(updatedEvent.availableSeats, 18);
});
