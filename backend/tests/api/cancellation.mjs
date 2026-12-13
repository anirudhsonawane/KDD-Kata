import assert from "node:assert/strict";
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

async function bookTickets(api, authorization, eventId, tickets) {
  const response = await api
    .post(`/api/events/${eventId}/book`)
    .set("Authorization", authorization)
    .send({ tickets });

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

async function createSecondCustomer(api) {
  const registration = await api.post("/api/auth/register").send({
    name: "Second Customer",
    email: "second-customer@example.test",
    password: "test-password-123",
  });

  assert.equal(registration.status, 201);

  const login = await api.post("/api/auth/login").send({
    email: "second-customer@example.test",
    password: "test-password-123",
  });

  assert.equal(login.status, 200);

  return `Bearer ${login.body.token}`;
}

test("customer can cancel a confirmed booking and restore seats", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin);

  const booking = await bookTickets(api, customer, event.id, 3);

  assert.equal(await getAvailableSeats(api, customer, event.id), 17);

  const cancellation = await api
    .post(`/api/bookings/${booking.id}/cancel`)
    .set("Authorization", customer);

  assert.equal(cancellation.status, 200);
  assert.equal(cancellation.body.id, booking.id);
  assert.equal(cancellation.body.eventId, event.id);
  assert.equal(cancellation.body.userId, booking.userId);
  assert.equal(cancellation.body.status, "CANCELLED");
  assert.equal(cancellation.body.tickets, 3);

  assert.equal(cancellation.body.totalPricePaise, booking.totalPricePaise);

  assert.equal(await getAvailableSeats(api, customer, event.id), 20);
});

test("booking cancellation requires authentication", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin);

  const booking = await bookTickets(api, customer, event.id, 2);

  const cancellation = await api.post(`/api/bookings/${booking.id}/cancel`);

  assert.equal(cancellation.status, 401);

  assert.equal(await getAvailableSeats(api, customer, event.id), 18);
});

test("customer cannot cancel another customer booking", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin);

  const booking = await bookTickets(api, customer, event.id, 2);

  const secondCustomer = await createSecondCustomer(api);

  const cancellation = await api
    .post(`/api/bookings/${booking.id}/cancel`)
    .set("Authorization", secondCustomer);

  assert.equal(cancellation.status, 404);

  assert.equal(await getAvailableSeats(api, customer, event.id), 18);

  const history = await api.get("/api/bookings").set("Authorization", customer);

  assert.equal(history.status, 200);
  assert.equal(history.body[0].status, "CONFIRMED");
});

test("rejects repeated cancellation without restoring seats twice", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin);

  const booking = await bookTickets(api, customer, event.id, 4);

  const firstCancellation = await api
    .post(`/api/bookings/${booking.id}/cancel`)
    .set("Authorization", customer);

  assert.equal(firstCancellation.status, 200);

  assert.equal(await getAvailableSeats(api, customer, event.id), 20);

  const secondCancellation = await api
    .post(`/api/bookings/${booking.id}/cancel`)
    .set("Authorization", customer);

  assert.equal(secondCancellation.status, 409);

  assert.equal(await getAvailableSeats(api, customer, event.id), 20);
});

test("cancelled bookings remain visible in booking history", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin);

  const booking = await bookTickets(api, customer, event.id, 2);

  const cancellation = await api
    .post(`/api/bookings/${booking.id}/cancel`)
    .set("Authorization", customer);

  assert.equal(cancellation.status, 200);

  const history = await api.get("/api/bookings").set("Authorization", customer);

  assert.equal(history.status, 200);
  assert.equal(history.body.length, 1);
  assert.equal(history.body[0].id, booking.id);
  assert.equal(history.body[0].status, "CANCELLED");
  assert.equal(history.body[0].tickets, 2);

  assert.equal(history.body[0].totalPricePaise, booking.totalPricePaise);
});
