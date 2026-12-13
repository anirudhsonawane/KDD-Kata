import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiRequest } from "./client";
import { listBookings, cancelBooking } from "./bookings.api";

vi.mock("./client", () => ({
  apiRequest: vi.fn(),
}));

const request = vi.mocked(apiRequest);
const token = "customer-token";
const bookingId = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  request.mockReset();
  request.mockResolvedValue([]);
});

describe("Bookings API", () => {
  it("retrieves authenticated booking history", async () => {
    await listBookings(token);

    expect(request).toHaveBeenCalledWith(
      "/api/bookings",
      expect.objectContaining({ token }),
    );
  });

  it("supports cancellation of history requests", async () => {
    const controller = new AbortController();

    await listBookings(token, controller.signal);

    expect(request).toHaveBeenCalledWith(
      "/api/bookings",
      expect.objectContaining({
        signal: controller.signal,
      }),
    );
  });

  it("submits cancellation without a request body", async () => {
    await cancelBooking(bookingId, token);

    expect(request).toHaveBeenCalledWith(
      `/api/bookings/${bookingId}/cancel`,
      expect.objectContaining({
        method: "POST",
        token,
      }),
    );

    expect(request.mock.calls[0]?.[1]?.body).toBeUndefined();
  });

  it("returns the updated cancelled booking", async () => {
    const cancelled = {
      id: bookingId,
      status: "CANCELLED",
      tickets: 2,
      totalPricePaise: 100000,
    };

    request.mockResolvedValueOnce(cancelled);

    expect(await cancelBooking(bookingId, token)).toEqual(cancelled);
  });
});
