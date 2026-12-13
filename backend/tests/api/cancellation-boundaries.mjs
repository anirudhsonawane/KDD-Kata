import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

import { setup, eventData } from "./event-fixtures.mjs";

import { calculateCancellationInventory } from "../../dist/booking.js";

const MAX_DATABASE_INTEGER = 2147483647;

async function createBookingFixture(api, admin, customer) {
  const eventResponse = await api
    .post("/api/events")
    .set("Authorization", admin)
    .send({
      ...eventData,
      availableSeats: 20,
    });

  assert.equal(eventResponse.status, 201);

  const event = eventResponse.body;

  const bookingResponse = await api
    .post(`/api/events/${event.id}/book`)
    .set("Authorization", customer)
    .send({ tickets: 2 });

  assert.equal(bookingResponse.status, 201);

  return {
    event,
    booking: bookingResponse.body,
  };
}

async function getAvailableSeats(api, customer, eventId) {
  const response = await api.get("/api/events").set("Authorization", customer);

  assert.equal(response.status, 200);

  const event = response.body.find((item) => item.id === eventId);

  assert.ok(event);

  return event.availableSeats;
}

async function getBooking(api, customer, bookingId) {
  const response = await api
    .get("/api/bookings")
    .set("Authorization", customer);

  assert.equal(response.status, 200);

  const booking = response.body.find((item) => item.id === bookingId);

  assert.ok(booking);

  return booking;
}

test("rejects an invalid booking ID during cancellation", async () => {
  const { api, customer } = setup();

  const response = await api
    .post("/api/bookings/invalid-id/cancel")
    .set("Authorization", customer);

  assert.equal(response.status, 400);
});

test("returns 404 when cancelling a nonexistent booking", async () => {
  const { api, customer } = setup();

  const response = await api
    .post(`/api/bookings/${randomUUID()}/cancel`)
    .set("Authorization", customer);

  assert.equal(response.status, 404);
});

test("rejects cancellation after an event has started", async () => {
  const { api, admin, customer } = setup();

  const { event, booking } = await createBookingFixture(api, admin, customer);

  const updatedEvent = await api
    .put(`/api/events/${event.id}`)
    .set("Authorization", admin)
    .send({
      ...eventData,
      startsAt: "2000-01-01T10:00:00.000Z",
      availableSeats: 18,
    });

  assert.equal(updatedEvent.status, 200);

  const cancellation = await api
    .post(`/api/bookings/${booking.id}/cancel`)
    .set("Authorization", customer);

  assert.equal(cancellation.status, 409);

  const storedBooking = await getBooking(api, customer, booking.id);

  assert.deepEqual(storedBooking, booking);
});

test("rejects cancellation when restoring seats would overflow inventory", async () => {
  const { api, admin, customer } = setup();

  const { event, booking } = await createBookingFixture(api, admin, customer);

  const restock = await api
    .post(`/api/events/${event.id}/add-seats`)
    .set("Authorization", admin)
    .send({
      seats: MAX_DATABASE_INTEGER - 18,
    });

  assert.equal(restock.status, 200);

  assert.equal(restock.body.availableSeats, MAX_DATABASE_INTEGER);

  const cancellation = await api
    .post(`/api/bookings/${booking.id}/cancel`)
    .set("Authorization", customer);

  assert.equal(cancellation.status, 400);

  assert.equal(
    await getAvailableSeats(api, customer, event.id),
    MAX_DATABASE_INTEGER,
  );

  const storedBooking = await getBooking(api, customer, booking.id);

  assert.deepEqual(storedBooking, booking);
});

test("cancellation is allowed before but not at the event start time", () => {
  const startsAt = new Date("2027-01-01T10:00:00.000Z");

  const event = {
    startsAt,
    availableSeats: 18,
  };

  const booking = {
    status: "CONFIRMED",
    tickets: 2,
  };

  const justBeforeStart = new Date(startsAt.getTime() - 1);

  assert.equal(
    calculateCancellationInventory(booking, event, justBeforeStart),
    20,
  );

  assert.throws(
    () => calculateCancellationInventory(booking, event, startsAt),
    {
      message: "Cannot cancel a booking after the event has started",
    },
  );

  assert.equal(event.availableSeats, 18);
  assert.equal(booking.status, "CONFIRMED");
});

test("allows cancellation when restored inventory equals the integer limit", async () => {
  const { api, admin, customer } = setup();

  const { event, booking } = await createBookingFixture(api, admin, customer);

  const restock = await api
    .post(`/api/events/${event.id}/add-seats`)
    .set("Authorization", admin)
    .send({
      seats: MAX_DATABASE_INTEGER - 20,
    });

  assert.equal(restock.status, 200);

  assert.equal(restock.body.availableSeats, MAX_DATABASE_INTEGER - 2);

  const cancellation = await api
    .post(`/api/bookings/${booking.id}/cancel`)
    .set("Authorization", customer);

  assert.equal(cancellation.status, 200);
  assert.equal(cancellation.body.status, "CANCELLED");
  assert.equal(cancellation.body.tickets, booking.tickets);

  assert.equal(cancellation.body.totalPricePaise, booking.totalPricePaise);

  assert.equal(cancellation.body.bookedAt, booking.bookedAt);

  assert.equal(
    await getAvailableSeats(api, customer, event.id),
    MAX_DATABASE_INTEGER,
  );
});
