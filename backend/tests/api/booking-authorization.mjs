import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

import { setup, eventData } from "./event-fixtures.mjs";

async function createBookingFixture(api, admin, customer) {
  const eventResponse = await api
    .post("/api/events")
    .set("Authorization", admin)
    .send(eventData);

  assert.equal(eventResponse.status, 201);

  const event = eventResponse.body;

  const bookingResponse = await api
    .post(`/api/events/${event.id}/book`)
    .set("Authorization", customer)
    .send({ tickets: 3 });

  assert.equal(bookingResponse.status, 201);

  return {
    event,
    booking: bookingResponse.body,
  };
}

async function assertBookingUnchanged(api, customer, event, booking) {
  const history = await api.get("/api/bookings").set("Authorization", customer);

  assert.equal(history.status, 200);

  const storedBooking = history.body.find((item) => item.id === booking.id);

  assert.ok(storedBooking);
  assert.equal(storedBooking.status, "CONFIRMED");

  const events = await api.get("/api/events").set("Authorization", customer);

  assert.equal(events.status, 200);

  const storedEvent = events.body.find((item) => item.id === event.id);

  assert.ok(storedEvent);

  assert.equal(
    storedEvent.availableSeats,
    event.availableSeats - booking.tickets,
  );
}

test("administrator cannot cancel another user booking", async () => {
  const { api, admin, customer } = setup();

  const { event, booking } = await createBookingFixture(api, admin, customer);

  const response = await api
    .post(`/api/bookings/${booking.id}/cancel`)
    .set("Authorization", admin)
    .send({
      userId: booking.userId,
    });

  assert.equal(response.status, 404);

  await assertBookingUnchanged(api, customer, event, booking);
});

test("booking history ignores client-supplied user identity", async () => {
  const { api, admin, customer } = setup();

  const { booking } = await createBookingFixture(api, admin, customer);

  const response = await api
    .get("/api/bookings")
    .query({
      userId: booking.userId,
    })
    .set("Authorization", admin);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, []);

  const ownerHistory = await api
    .get("/api/bookings")
    .set("Authorization", customer);

  assert.equal(ownerHistory.status, 200);
  assert.equal(ownerHistory.body.length, 1);
  assert.equal(ownerHistory.body[0].id, booking.id);
});

test("unauthorized and nonexistent bookings return identical errors", async () => {
  const { api, admin, customer } = setup();

  const { event, booking } = await createBookingFixture(api, admin, customer);

  const unauthorized = await api
    .post(`/api/bookings/${booking.id}/cancel`)
    .set("Authorization", admin);

  const nonexistent = await api
    .post(`/api/bookings/${randomUUID()}/cancel`)
    .set("Authorization", admin);

  assert.equal(unauthorized.status, 404);
  assert.equal(nonexistent.status, 404);

  assert.deepEqual(unauthorized.body, nonexistent.body);

  await assertBookingUnchanged(api, customer, event, booking);
});

test("invalid JWT cannot access or cancel bookings", async () => {
  const { api, admin, customer } = setup();

  const { event, booking } = await createBookingFixture(api, admin, customer);

  const invalidAuthorization = "Bearer invalid.jwt.token";

  const history = await api
    .get("/api/bookings")
    .set("Authorization", invalidAuthorization);

  assert.equal(history.status, 401);

  const cancellation = await api
    .post(`/api/bookings/${booking.id}/cancel`)
    .set("Authorization", invalidAuthorization);

  assert.equal(cancellation.status, 401);

  await assertBookingUnchanged(api, customer, event, booking);
});
