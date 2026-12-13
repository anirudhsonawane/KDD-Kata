import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "./client";
import {
  createEvent,
  updateEvent,
  deleteEvent,
  addSeats,
} from "./admin.api";

vi.mock("./client", () => ({
  apiRequest: vi.fn(),
}));

const request = vi.mocked(apiRequest);
const token = "admin-token";
const id = "11111111-1111-4111-8111-111111111111";

const payload = {
  eventCode: "MUSIC-01",
  name: "Live Music",
  venue: "Pune",
  category: "Music",
  startsAt: "2027-06-15T12:30:00.000Z",
  ticketPricePaise: 50000,
  availableSeats: 100,
};

beforeEach(() => {
  request.mockReset();
});

describe("Administrator API", () => {
  it("creates events with administrator credentials", async () => {
    await createEvent(payload, token);

    expect(request).toHaveBeenCalledWith("/api/events", {
      method: "POST",
      token,
      body: payload,
    });
  });

  it("updates events using the full event contract", async () => {
    await updateEvent(id, payload, token);

    expect(request).toHaveBeenCalledWith(`/api/events/${id}`, {
      method: "PUT",
      token,
      body: payload,
    });
  });

  it("deletes an event without sending a body", async () => {
    await deleteEvent(id, token);

    expect(request).toHaveBeenCalledWith(`/api/events/${id}`, {
      method: "DELETE",
      token,
    });
  });

  it("adds inventory through the dedicated endpoint", async () => {
    await addSeats(id, 20, token);

    expect(request).toHaveBeenCalledWith(
      `/api/events/${id}/add-seats`,
      {
        method: "POST",
        token,
        body: { seats: 20 },
      },
    );
  });
});
