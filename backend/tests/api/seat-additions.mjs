import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

import { setup, eventData } from "./event-fixtures.mjs";

async function createEvent(api, admin, overrides = {}) {
  const response = await api
    .post("/api/events")
    .set("Authorization", admin)
    .send({
      ...eventData,
      ...overrides,
    });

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

test("rejects invalid seat quantities without modifying inventory", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin);

  const invalidQuantities = [0, -1, 1.5, "10", null, 2147483648];

  for (const seats of invalidQuantities) {
    const response = await api
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", admin)
      .send({ seats });

    assert.equal(
      response.status,
      400,
      `Expected rejection for quantity: ${seats}`,
    );
  }

  const missingQuantity = await api
    .post(`/api/events/${event.id}/add-seats`)
    .set("Authorization", admin)
    .send({});

  assert.equal(missingQuantity.status, 400);

  assert.equal(
    await getAvailableSeats(api, customer, event.id),
    event.availableSeats,
  );
});

test("rejects invalid event IDs when adding seats", async () => {
  const { api, admin } = setup();

  const response = await api
    .post("/api/events/invalid-id/add-seats")
    .set("Authorization", admin)
    .send({ seats: 10 });

  assert.equal(response.status, 400);
});

test("returns 404 when adding seats to a nonexistent event", async () => {
  const { api, admin } = setup();

  const response = await api
    .post(`/api/events/${randomUUID()}/add-seats`)
    .set("Authorization", admin)
    .send({ seats: 10 });

  assert.equal(response.status, 404);
});

test("rejects inventory overflow without modifying available seats", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin, {
    availableSeats: 2147483647,
  });

  const response = await api
    .post(`/api/events/${event.id}/add-seats`)
    .set("Authorization", admin)
    .send({ seats: 1 });

  assert.equal(response.status, 400);

  assert.equal(await getAvailableSeats(api, customer, event.id), 2147483647);
});

test("administrator can restock a sold-out event", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin, {
    availableSeats: 2,
  });

  const booking = await api
    .post(`/api/events/${event.id}/book`)
    .set("Authorization", customer)
    .send({ tickets: 2 });

  assert.equal(booking.status, 201);

  assert.equal(await getAvailableSeats(api, customer, event.id), 0);

  const restock = await api
    .post(`/api/events/${event.id}/add-seats`)
    .set("Authorization", admin)
    .send({ seats: 5 });

  assert.equal(restock.status, 200);
  assert.equal(restock.body.availableSeats, 5);

  const secondBooking = await api
    .post(`/api/events/${event.id}/book`)
    .set("Authorization", customer)
    .send({ tickets: 3 });

  assert.equal(secondBooking.status, 201);

  assert.equal(await getAvailableSeats(api, customer, event.id), 2);
});
