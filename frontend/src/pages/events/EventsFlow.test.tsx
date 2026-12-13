import { CUSTOMER_TOKEN } from "../../test/tokens";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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


describe("Event discovery boundaries", () => {
  it.each([
    ["10.123", "Enter a valid non-negative ticket price."],
    ["21474836.48", "Ticket price exceeds the supported range."],
  ])("rejects unsupported price %s", async (price, message) => {
    const user = setup();

    await screen.findByRole("heading", {
      name: "Live Music",
    });

    fireEvent.change(
      screen.getByLabelText(/^minimum price/i),
      { target: { value: price } },
    );

    await user.click(
      screen.getByRole("button", { name: /^search events$/i }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(searchEvents).not.toHaveBeenCalled();
  });

  it("rejects inverted price ranges", async () => {
    const user = setup();

    await screen.findByRole("heading", { name: "Live Music" });

    fireEvent.change(
      screen.getByLabelText(/^minimum price/i),
      { target: { value: "1000" } },
    );

    fireEvent.change(
      screen.getByLabelText(/^maximum price/i),
      { target: { value: "500" } },
    );

    await user.click(
      screen.getByRole("button", { name: /^search events$/i }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Minimum price cannot exceed maximum price.",
    );

    expect(searchEvents).not.toHaveBeenCalled();
  });

  it("rejects inverted date ranges", async () => {
    const user = setup();

    await screen.findByRole("heading", { name: "Live Music" });

    fireEvent.change(
      screen.getByLabelText(/^from date/i),
      { target: { value: "2027-07-01" } },
    );

    fireEvent.change(
      screen.getByLabelText(/^to date/i),
      { target: { value: "2027-06-01" } },
    );

    await user.click(
      screen.getByRole("button", { name: /^search events$/i }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Start date cannot be after the end date.",
    );

    expect(searchEvents).not.toHaveBeenCalled();
  });

  it("normalizes combined event search filters", async () => {
    const user = setup();

    await screen.findByRole("heading", { name: "Live Music" });

    await user.type(
      screen.getByLabelText(/^event name/i),
      " Live ",
    );

    await user.type(
      screen.getByLabelText(/^venue/i),
      " Pune ",
    );

    await user.selectOptions(
      screen.getByLabelText(/^category/i),
      "Music",
    );

    fireEvent.change(
      screen.getByLabelText(/^from date/i),
      { target: { value: "2027-06-01" } },
    );

    fireEvent.change(
      screen.getByLabelText(/^to date/i),
      { target: { value: "2027-06-30" } },
    );

    fireEvent.change(
      screen.getByLabelText(/^minimum price/i),
      { target: { value: "99.99" } },
    );

    fireEvent.change(
      screen.getByLabelText(/^maximum price/i),
      { target: { value: "500.50" } },
    );

    await user.click(
      screen.getByRole("button", { name: /^search events$/i }),
    );

    await waitFor(() => {
      expect(searchEvents).toHaveBeenCalledWith(
        {
          name: "Live",
          venue: "Pune",
          category: "Music",
          from: "2027-06-01",
          to: "2027-06-30",
          minPricePaise: 9999,
          maxPricePaise: 50050,
        },
        CUSTOMER_TOKEN,
        expect.anything(),
      );
    });
  });

  it("clears filters and restores the event list", async () => {
    const user = setup();

    await screen.findByRole("heading", { name: "Live Music" });

    await user.type(
      screen.getByLabelText(/^event name/i),
      "Live",
    );

    await user.click(
      screen.getByRole("button", { name: /^search events$/i }),
    );

    await screen.findByRole("heading", { name: "Live Music" });

    await user.click(
      screen.getByRole("button", { name: /^clear filters$/i }),
    );

    expect(screen.getByLabelText(/^event name/i)).toHaveValue("");

    await waitFor(() => {
      expect(listEvents).toHaveBeenCalledTimes(2);
    });

    expect(
      await screen.findByRole("heading", { name: "Live Music" }),
    ).toBeVisible();
  });

  it("retries a failed search with the original filters", async () => {
    vi.mocked(searchEvents).mockRejectedValueOnce(
      new ApiError(503, "UNAVAILABLE", "Search unavailable"),
    );

    const user = setup();

    await screen.findByRole("heading", { name: "Live Music" });

    await user.type(
      screen.getByLabelText(/^event name/i),
      "Live",
    );

    await user.click(
      screen.getByRole("button", { name: /^search events$/i }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Search unavailable",
    );

    await user.click(
      screen.getByRole("button", { name: /^try again$/i }),
    );

    expect(
      await screen.findByRole("heading", { name: "Live Music" }),
    ).toBeVisible();

    expect(searchEvents).toHaveBeenCalledTimes(2);

    expect(searchEvents).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: "Live" }),
      CUSTOMER_TOKEN,
      expect.anything(),
    );
  });

  it("displays an empty state when no upcoming events exist", async () => {
    vi.mocked(listEvents).mockResolvedValueOnce([]);

    setup();

    expect(
      await screen.findByRole("heading", {
        name: /no upcoming events/i,
      }),
    ).toBeVisible();
  });
});
