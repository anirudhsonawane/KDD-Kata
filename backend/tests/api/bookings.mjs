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

async function getAvailableSeats(api, customer, eventId) {
  const response = await api.get("/api/events").set("Authorization", customer);

  assert.equal(response.status, 200);

  const event = response.body.find((item) => item.id === eventId);

  assert.ok(event);

  return event.availableSeats;
}

test("customer can book tickets and available seats are reduced", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin);

  const booking = await api
    .post(`/api/events/${event.id}/book`)
    .set("Authorization", customer)
    .send({ tickets: 2 });

  assert.equal(booking.status, 201);
  assert.equal(booking.body.eventId, event.id);
  assert.equal(booking.body.tickets, 2);
  assert.equal(booking.body.totalPricePaise, 100000);
  assert.equal(booking.body.status, "CONFIRMED");

  assert.equal(await getAvailableSeats(api, customer, event.id), 18);
});

test("booking requires authentication", async () => {
  const { api, admin } = setup();

  const event = await createEvent(api, admin);

  const response = await api
    .post(`/api/events/${event.id}/book`)
    .send({ tickets: 1 });

  assert.equal(response.status, 401);
});

test("rejects invalid ticket quantities without reducing seats", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin);

  const invalidQuantities = [0, -1, 1.5, "2", null, 2147483648];

  for (const tickets of invalidQuantities) {
    const response = await api
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", customer)
      .send({ tickets });

    assert.equal(
      response.status,
      400,
      `Expected rejection for quantity: ${tickets}`,
    );
  }

  const missingQuantity = await api
    .post(`/api/events/${event.id}/book`)
    .set("Authorization", customer)
    .send({});

  assert.equal(missingQuantity.status, 400);

  assert.equal(
    await getAvailableSeats(api, customer, event.id),
    event.availableSeats,
  );
});

test("rejects an invalid event ID", async () => {
  const { api, customer } = setup();

  const response = await api
    .post("/api/events/invalid-id/book")
    .set("Authorization", customer)
    .send({ tickets: 1 });

  assert.equal(response.status, 400);
});

test("returns 404 when booking a nonexistent event", async () => {
  const { api, customer } = setup();

  const response = await api
    .post(`/api/events/${randomUUID()}/book`)
    .set("Authorization", customer)
    .send({ tickets: 1 });

  assert.equal(response.status, 404);
});

test("rejects bookings exceeding available seats", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin, {
    availableSeats: 3,
  });

  const response = await api
    .post(`/api/events/${event.id}/book`)
    .set("Authorization", customer)
    .send({ tickets: 4 });

  assert.equal(response.status, 409);

  assert.equal(await getAvailableSeats(api, customer, event.id), 3);
});

test("rejects bookings for events that have already started", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin, {
    startsAt: "2000-01-01T10:00:00.000Z",
  });

  const response = await api
    .post(`/api/events/${event.id}/book`)
    .set("Authorization", customer)
    .send({ tickets: 1 });

  assert.equal(response.status, 409);
});

test("allows booking all remaining seats and rejects further bookings", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin, {
    availableSeats: 3,
  });

  const booking = await api
    .post(`/api/events/${event.id}/book`)
    .set("Authorization", customer)
    .send({ tickets: 3 });

  assert.equal(booking.status, 201);
  assert.equal(booking.body.tickets, 3);

  assert.equal(await getAvailableSeats(api, customer, event.id), 0);

  const additionalBooking = await api
    .post(`/api/events/${event.id}/book`)
    .set("Authorization", customer)
    .send({ tickets: 1 });

  assert.equal(additionalBooking.status, 409);

  assert.equal(await getAvailableSeats(api, customer, event.id), 0);
});

test("rejects booking totals exceeding the database integer range", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin, {
    ticketPricePaise: 2147483647,
    availableSeats: 5,
  });

  const response = await api
    .post(`/api/events/${event.id}/book`)
    .set("Authorization", customer)
    .send({ tickets: 2 });

  assert.equal(response.status, 400);

  assert.equal(await getAvailableSeats(api, customer, event.id), 5);
});
