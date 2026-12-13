import assert from "node:assert/strict";
import { test } from "node:test";

import { setup, eventData } from "./event-fixtures.mjs";

async function createEvent(api, admin) {
  const response = await api
    .post("/api/events")
    .set("Authorization", admin)
    .send(eventData);

  assert.equal(response.status, 201);

  return response.body;
}

async function getAvailableSeats(api, authorization, eventId) {
  const response = await api
    .get("/api/events")
    .set("Authorization", authorization);

  assert.equal(response.status, 200);

  const event = response.body.find((item) => item.id === eventId);

  assert.ok(event);

  return event.availableSeats;
}

test("administrator can add seats to an existing event", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin);

  const response = await api
    .post(`/api/events/${event.id}/add-seats`)
    .set("Authorization", admin)
    .send({ seats: 10 });

  assert.equal(response.status, 200);
  assert.equal(response.body.id, event.id);

  assert.equal(response.body.availableSeats, event.availableSeats + 10);

  assert.equal(
    await getAvailableSeats(api, customer, event.id),
    event.availableSeats + 10,
  );
});

test("customer cannot add seats to an event", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin);

  const response = await api
    .post(`/api/events/${event.id}/add-seats`)
    .set("Authorization", customer)
    .send({ seats: 10 });

  assert.equal(response.status, 403);

  assert.equal(
    await getAvailableSeats(api, customer, event.id),
    event.availableSeats,
  );
});

test("adding seats requires authentication", async () => {
  const { api, admin } = setup();

  const event = await createEvent(api, admin);

  const response = await api
    .post(`/api/events/${event.id}/add-seats`)
    .send({ seats: 10 });

  assert.equal(response.status, 401);
});
