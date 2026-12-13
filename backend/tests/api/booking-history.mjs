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

async function bookTickets(api, authorization, eventId, tickets) {
  const response = await api
    .post(`/api/events/${eventId}/book`)
    .set("Authorization", authorization)
    .send({ tickets });

  assert.equal(response.status, 201);

  return response.body;
}

test("customer can retrieve their booking history", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin);

  const booking = await bookTickets(api, customer, event.id, 2);

  const response = await api
    .get("/api/bookings")
    .set("Authorization", customer);

  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body));
  assert.equal(response.body.length, 1);

  const storedBooking = response.body[0];

  assert.equal(storedBooking.id, booking.id);
  assert.equal(storedBooking.eventId, event.id);
  assert.equal(storedBooking.userId, booking.userId);
  assert.equal(storedBooking.tickets, 2);
  assert.equal(storedBooking.totalPricePaise, 100000);
  assert.equal(storedBooking.status, "CONFIRMED");
  assert.equal(storedBooking.bookedAt, booking.bookedAt);
});

test("booking history requires authentication", async () => {
  const { api } = setup();

  const response = await api.get("/api/bookings");

  assert.equal(response.status, 401);
});

test("returns an empty array when customer has no bookings", async () => {
  const { api, customer } = setup();

  const response = await api
    .get("/api/bookings")
    .set("Authorization", customer);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, []);
});

test("customers cannot view another user booking history", async () => {
  const { api, admin, customer } = setup();

  const event = await createEvent(api, admin);

  const firstBooking = await bookTickets(api, customer, event.id, 2);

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

  const secondCustomer = `Bearer ${login.body.token}`;

  const secondBooking = await bookTickets(api, secondCustomer, event.id, 3);

  const firstHistory = await api
    .get("/api/bookings")
    .set("Authorization", customer);

  assert.equal(firstHistory.status, 200);
  assert.equal(firstHistory.body.length, 1);
  assert.equal(firstHistory.body[0].id, firstBooking.id);

  const secondHistory = await api
    .get("/api/bookings")
    .set("Authorization", secondCustomer);

  assert.equal(secondHistory.status, 200);
  assert.equal(secondHistory.body.length, 1);
  assert.equal(secondHistory.body[0].id, secondBooking.id);

  assert.notEqual(firstHistory.body[0].userId, secondHistory.body[0].userId);
});
