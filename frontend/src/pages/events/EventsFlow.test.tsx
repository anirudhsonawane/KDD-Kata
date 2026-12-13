import { CUSTOMER_TOKEN } from "../../test/tokens";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import { AppRoutes } from "../../routes/AppRoutes";
import { AuthProvider } from "../../auth/AuthProvider";

import { listEvents, searchEvents, bookTickets } from "../../api/events.api";

import { ApiError } from "../../api/client";

import type { Event } from "../../types/event.types";

vi.mock("../../api/events.api", () => ({
  listEvents: vi.fn(),
  searchEvents: vi.fn(),
  bookTickets: vi.fn(),
}));

const event: Event = {
  id: "11111111-1111-4111-8111-111111111111",
  eventCode: "MUSIC-01",
  name: "Live Music",
  venue: "Pune",
  category: "Music",
  startsAt: "2027-06-15T12:30:00.000Z",
  ticketPricePaise: 50000,
  availableSeats: 10,
  createdAt: "2026-12-13T07:00:00.000Z",
  updatedAt: "2026-12-13T07:00:00.000Z",
};

const customer = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Demo Customer",
  email: "customer@example.test",
  role: "CUSTOMER",
};

function setup(path = "/events") {
  sessionStorage.setItem(
    "ticketly.session",
    JSON.stringify({
      user: customer,
      token: CUSTOMER_TOKEN,
    }),
  );

  const user = userEvent.setup();

  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );

  return user;
}

beforeEach(() => {
  sessionStorage.clear();
  vi.resetAllMocks();

  vi.mocked(listEvents).mockResolvedValue([event]);
  vi.mocked(searchEvents).mockResolvedValue([event]);
});

describe("Customer event flow", () => {
  it("displays events returned by the backend", async () => {
    setup();

    expect(
      await screen.findByRole("heading", {
        name: "Live Music",
      }),
    ).toBeVisible();

    expect(listEvents).toHaveBeenCalledWith(
      CUSTOMER_TOKEN,
      expect.anything(),
    );
  });

  it("submits search filters to the backend", async () => {
    const user = setup();

    await screen.findByRole("heading", {
      name: "Live Music",
    });

    await user.type(screen.getByLabelText(/^event name/i), "Live");

    await user.click(
      screen.getByRole("button", {
        name: /^search events$/i,
      }),
    );

    await waitFor(() => {
      expect(searchEvents).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Live" }),
        CUSTOMER_TOKEN,
        expect.anything(),
      );
    });
  });

  it("displays empty search results", async () => {
    vi.mocked(searchEvents).mockResolvedValueOnce([]);

    const user = setup();

    await screen.findByRole("heading", {
      name: "Live Music",
    });

    await user.type(screen.getByLabelText(/^event name/i), "nonexistent");

    await user.click(
      screen.getByRole("button", {
        name: /^search events$/i,
      }),
    );

    expect(
      await screen.findByRole("heading", {
        name: /no matching events/i,
      }),
    ).toBeVisible();
  });

  it("opens the event details page", async () => {
    const user = setup();

    await user.click(
      await screen.findByRole("button", {
        name: "View event: Live Music",
      }),
    );

    expect(
      await screen.findByRole("heading", {
        name: "Live Music",
        level: 1,
      }),
    ).toBeVisible();

    expect(screen.getByLabelText(/^ticket quantity/i)).toBeVisible();
  });

  it("calculates the total and creates a booking", async () => {
    vi.mocked(bookTickets).mockResolvedValueOnce({
      id: "booking-1",
      userId: customer.id,
      eventId: event.id,
      tickets: 2,
      totalPricePaise: 100000,
      status: "CONFIRMED",
      bookedAt: "2026-12-13T08:00:00.000Z",
    });

    const user = setup(`/events/${event.id}`);

    const quantity = await screen.findByLabelText(/^ticket quantity/i);

    await user.clear(quantity);
    await user.type(quantity, "2");

    expect(screen.getByText("₹1,000")).toBeVisible();

    await user.click(
      screen.getByRole("button", {
        name: /^book tickets$/i,
      }),
    );

    expect(
      await screen.findByRole("heading", {
        name: /booking confirmed/i,
      }),
    ).toBeVisible();

    expect(bookTickets).toHaveBeenCalledWith(
      event.id,
      2,
      CUSTOMER_TOKEN,
      expect.anything(),
    );
  });

  it("disables booking when the event is sold out", async () => {
    vi.mocked(listEvents).mockResolvedValue([{ ...event, availableSeats: 0 }]);

    setup(`/events/${event.id}`);

    expect(
      await screen.findByRole("button", {
        name: /^book tickets$/i,
      }),
    ).toBeDisabled();

    expect(bookTickets).not.toHaveBeenCalled();
  });

  it("displays booking conflicts returned by the server", async () => {
    vi.mocked(bookTickets).mockRejectedValueOnce(
      new ApiError(409, "INSUFFICIENT_SEATS", "Not enough available seats"),
    );

    const user = setup(`/events/${event.id}`);

    await user.click(
      await screen.findByRole("button", {
        name: /^book tickets$/i,
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Not enough available seats",
    );
  });

  it("clears expired sessions after a protected API failure", async () => {
    vi.mocked(listEvents).mockRejectedValueOnce(
      new ApiError(401, "UNAUTHENTICATED", "Invalid or expired token"),
    );

    setup();

    expect(
      await screen.findByRole("heading", {
        name: /welcome back/i,
      }),
    ).toBeVisible();

    expect(sessionStorage.getItem("ticketly.session")).toBeNull();
  });
});

describe("Uncertain booking outcomes", () => {
  it("blocks immediate resubmission after a network failure", async () => {
    vi.mocked(bookTickets).mockRejectedValueOnce(
      new ApiError(
        0,
        "NETWORK_ERROR",
        "Connection interrupted",
      ),
    );

    const user = setup(`/events/${event.id}`);

    const button = await screen.findByRole("button", {
      name: /^book tickets$/i,
    });

    await user.click(button);

    expect(await screen.findByRole("alert"))
      .toHaveTextContent("Check My bookings");

    expect(button).toBeDisabled();

    await user.click(button);

    expect(bookTickets).toHaveBeenCalledTimes(1);
  });
});
