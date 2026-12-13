import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiRequest } from "./client";

import { listEvents, searchEvents, bookTickets } from "./events.api";

vi.mock("./client", () => ({
  apiRequest: vi.fn(),
}));

const request = vi.mocked(apiRequest);

const token = "customer-token";

const eventId = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  request.mockReset();
  request.mockResolvedValue([]);
});

describe("Events API", () => {
  it("retrieves events using the authenticated session", async () => {
    await listEvents(token);

    expect(request).toHaveBeenCalledWith(
      "/api/events",
      expect.objectContaining({ token }),
    );
  });

  it("serializes all supported search filters", async () => {
    await searchEvents(
      {
        name: "Live Music",
        venue: "Pune",
        category: "Music",
        from: "2027-01-01",
        to: "2027-12-31",
        minPricePaise: 10000,
        maxPricePaise: 50000,
      },
      token,
    );

    const path = request.mock.calls[0]![0];

    const url = new URL(path, "http://localhost");

    expect(url.pathname).toBe("/api/events/search");

    expect(Object.fromEntries(url.searchParams)).toEqual({
      name: "Live Music",
      venue: "Pune",
      category: "Music",
      from: "2027-01-01",
      to: "2027-12-31",
      minPricePaise: "10000",
      maxPricePaise: "50000",
    });
  });

  it("omits empty filters while preserving zero prices", async () => {
    await searchEvents(
      {
        name: " ",
        venue: "",
        minPricePaise: 0,
      },
      token,
    );

    expect(request.mock.calls[0]![0]).toBe(
      "/api/events/search?minPricePaise=0",
    );
  });

  it("passes request cancellation signals", async () => {
    const controller = new AbortController();

    await listEvents(token, controller.signal);

    expect(request).toHaveBeenCalledWith(
      "/api/events",
      expect.objectContaining({
        signal: controller.signal,
      }),
    );
  });

  it("submits only the requested ticket quantity", async () => {
    await bookTickets(eventId, 3, token);

    expect(request).toHaveBeenCalledWith(
      `/api/events/${eventId}/book`,
      expect.objectContaining({
        method: "POST",
        token,
        body: { tickets: 3 },
      }),
    );
  });

  it("returns the confirmed booking from the server", async () => {
    const booking = {
      id: "booking-1",
      eventId,
      tickets: 2,
      totalPricePaise: 100000,
      status: "CONFIRMED",
    };

    request.mockResolvedValueOnce(booking);

    expect(await bookTickets(eventId, 2, token)).toEqual(booking);
  });
});
