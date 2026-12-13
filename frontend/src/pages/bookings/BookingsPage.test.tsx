import { CUSTOMER_TOKEN } from "../../test/tokens";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import { AppRoutes } from "../../routes/AppRoutes";
import { AuthProvider } from "../../auth/AuthProvider";

import { listBookings, cancelBooking } from "../../api/bookings.api";

import { listEvents } from "../../api/events.api";
import { ApiError } from "../../api/client";

import type { Booking } from "../../types/booking.types";
import type { Event } from "../../types/event.types";

vi.mock("../../api/bookings.api", () => ({
  listBookings: vi.fn(),
  cancelBooking: vi.fn(),
}));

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
  ticketPricePaise: 60000,
  availableSeats: 10,
  createdAt: "2026-12-13T07:00:00.000Z",
  updatedAt: "2026-12-13T07:00:00.000Z",
};

const confirmed: Booking = {
  id: "booking-confirmed",
  userId: "customer-1",
  eventId: event.id,
  tickets: 2,
  totalPricePaise: 100000,
  status: "CONFIRMED",
  bookedAt: "2026-12-13T08:00:00.000Z",
};

const cancelled: Booking = {
  ...confirmed,
  id: "booking-cancelled",
  tickets: 1,
  totalPricePaise: 50000,
  status: "CANCELLED",
};

function setup() {
  sessionStorage.setItem(
    "ticketly.session",
    JSON.stringify({
      user: {
        id: "customer-1",
        name: "Demo Customer",
        email: "customer@example.test",
        role: "CUSTOMER",
      },
      token: CUSTOMER_TOKEN,
    }),
  );

  const user = userEvent.setup();

  render(
    <MemoryRouter initialEntries={["/bookings"]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );

  return user;
}

async function confirmedCard() {
  return screen.findByRole("article", {
    name: /booking booking-confirmed/i,
  });
}

async function beginCancellation(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    within(await confirmedCard()).getByRole("button", {
      name: /^cancel booking$/i,
    }),
  );
}

beforeEach(() => {
  sessionStorage.clear();
  vi.resetAllMocks();

  vi.mocked(listBookings).mockResolvedValue([confirmed, cancelled]);

  vi.mocked(listEvents).mockResolvedValue([event]);
});

describe("Customer booking history", () => {
  it("loads authenticated booking records", async () => {
    setup();

    expect(await confirmedCard()).toBeVisible();

    expect(listBookings).toHaveBeenCalledWith(
      CUSTOMER_TOKEN,
      expect.anything(),
    );

    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("preserves original booking prices", async () => {
    setup();

    const card = within(await confirmedCard());

    expect(
      await card.findByRole("heading", {
        name: "Live Music",
      }),
    ).toBeVisible();

    expect(card.getByText("₹1,000")).toBeVisible();
    expect(card.queryByText("₹1,200")).not.toBeInTheDocument();
  });

  it("displays confirmed bookings only when filtered", async () => {
    const user = setup();

    await confirmedCard();

    await user.click(
      screen.getByRole("button", {
        name: /^confirmed$/i,
      }),
    );

    expect(screen.getAllByRole("article")).toHaveLength(1);

    expect(await confirmedCard()).toBeVisible();
  });

  it("displays cancelled bookings without cancellation actions", async () => {
    const user = setup();

    await confirmedCard();

    await user.click(
      screen.getByRole("button", {
        name: /^cancelled$/i,
      }),
    );

    const card = await screen.findByRole("article", {
      name: /booking booking-cancelled/i,
    });

    expect(screen.getAllByRole("article")).toHaveLength(1);

    expect(
      within(card).queryByRole("button", {
        name: /^cancel booking$/i,
      }),
    ).not.toBeInTheDocument();
  });

  it("displays an empty booking history", async () => {
    vi.mocked(listBookings).mockResolvedValueOnce([]);

    setup();

    expect(
      await screen.findByRole("heading", {
        name: /no bookings yet/i,
      }),
    ).toBeVisible();
  });

  it("retains history when event metadata is unavailable", async () => {
    vi.mocked(listEvents).mockResolvedValueOnce([]);

    setup();

    const card = within(await confirmedCard());

    expect(
      card.getByRole("heading", {
        name: "Event details unavailable",
      }),
    ).toBeVisible();

    expect(card.getByText("₹1,000")).toBeVisible();
  });

  it("requires explicit confirmation before cancelling", async () => {
    const user = setup();

    await beginCancellation(user);

    expect(cancelBooking).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", {
        name: /keep booking/i,
      }),
    );

    expect(cancelBooking).not.toHaveBeenCalled();

    expect(
      within(await confirmedCard()).getByRole("button", {
        name: /^cancel booking$/i,
      }),
    ).toBeEnabled();
  });

  it("updates the booking using the server cancellation response", async () => {
    vi.mocked(cancelBooking).mockResolvedValueOnce({
      ...confirmed,
      status: "CANCELLED",
    });

    const user = setup();

    await beginCancellation(user);

    await user.click(
      screen.getByRole("button", {
        name: /confirm cancellation/i,
      }),
    );

    expect(
      await screen.findByText("Booking cancelled successfully."),
    ).toBeVisible();

    expect(cancelBooking).toHaveBeenCalledWith(
      confirmed.id,
      CUSTOMER_TOKEN,
      expect.anything(),
    );

    const card = within(await confirmedCard());

    expect(card.getByText("₹1,000")).toBeVisible();

    expect(
      card.queryByRole("button", {
        name: /^cancel booking$/i,
      }),
    ).not.toBeInTheDocument();
  });

  it("preserves a booking when cancellation is rejected", async () => {
    vi.mocked(cancelBooking).mockRejectedValueOnce(
      new ApiError(409, "EVENT_STARTED", "Event has already started"),
    );

    const user = setup();

    await beginCancellation(user);

    await user.click(
      screen.getByRole("button", {
        name: /confirm cancellation/i,
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Event has already started",
    );

    expect(
      within(await confirmedCard()).getByRole("button", {
        name: /^cancel booking$/i,
      }),
    ).toBeEnabled();
  });

  it("prevents duplicate cancellation submissions", async () => {
    let resolve!: (booking: Booking) => void;

    vi.mocked(cancelBooking).mockImplementationOnce(
      () =>
        new Promise<Booking>((done) => {
          resolve = done;
        }),
    );

    const user = setup();

    await beginCancellation(user);

    const button = screen.getByRole("button", {
      name: /confirm cancellation/i,
    });

    await user.click(button);

    expect(button).toBeDisabled();

    await user.click(button);

    expect(cancelBooking).toHaveBeenCalledTimes(1);

    resolve({
      ...confirmed,
      status: "CANCELLED",
    });

    expect(
      await screen.findByText("Booking cancelled successfully."),
    ).toBeVisible();
  });

  it("clears an expired authenticated session", async () => {
    vi.mocked(listBookings).mockRejectedValueOnce(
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


describe("Booking history recovery", () => {
  it("recovers from a failed booking history request", async () => {
    vi.mocked(listBookings).mockRejectedValueOnce(
      new ApiError(503, "UNAVAILABLE", "History unavailable"),
    );

    const user = setup();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "History unavailable",
    );

    await user.click(
      screen.getByRole("button", { name: /^try again$/i }),
    );

    expect(await confirmedCard()).toBeVisible();
    expect(listBookings).toHaveBeenCalledTimes(2);
  });

  it("retains booking records when event metadata fails", async () => {
    vi.mocked(listEvents).mockRejectedValueOnce(
      new ApiError(503, "UNAVAILABLE", "Events unavailable"),
    );

    setup();

    const card = within(await confirmedCard());

    expect(
      card.getByRole("heading", {
        name: "Event details unavailable",
      }),
    ).toBeVisible();

    expect(card.getByText("₹1,000")).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("restores all bookings from an empty filtered result", async () => {
    vi.mocked(listBookings).mockResolvedValueOnce([confirmed]);

    const user = setup();

    await confirmedCard();

    await user.click(
      screen.getByRole("button", { name: /^cancelled$/i }),
    );

    expect(
      await screen.findByRole("heading", {
        name: /no matching bookings/i,
      }),
    ).toBeVisible();

    await user.click(
      screen.getByRole("button", {
        name: /^show all bookings$/i,
      }),
    );

    expect(await confirmedCard()).toBeVisible();

    expect(
      screen.getByRole("button", {
        name: /^all bookings$/i,
      }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("blocks cancellation retries after an uncertain response", async () => {
    vi.mocked(cancelBooking).mockRejectedValueOnce(
      new ApiError(0, "NETWORK_ERROR", "Connection interrupted"),
    );

    const user = setup();

    await beginCancellation(user);

    await user.click(
      screen.getByRole("button", {
        name: /confirm cancellation/i,
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Refresh your booking history before trying again.",
    );

    const button = within(await confirmedCard()).getByRole(
      "button",
      { name: /^cancel booking$/i },
    );

    expect(button).toBeDisabled();

    await user.click(button);

    expect(cancelBooking).toHaveBeenCalledTimes(1);
  });

  it("restores cancellation controls after refreshing history", async () => {
    vi.mocked(cancelBooking).mockRejectedValueOnce(
      new ApiError(503, "UNAVAILABLE", "Cancellation unavailable"),
    );

    const user = setup();

    await beginCancellation(user);

    await user.click(
      screen.getByRole("button", {
        name: /confirm cancellation/i,
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Refresh your booking history before trying again.",
    );

    await user.click(
      screen.getByRole("button", {
        name: /^refresh bookings$/i,
      }),
    );

    expect(
      within(await confirmedCard()).getByRole("button", {
        name: /^cancel booking$/i,
      }),
    ).toBeEnabled();

    expect(listBookings).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("clears the session if cancellation returns unauthorized", async () => {
    vi.mocked(cancelBooking).mockRejectedValueOnce(
      new ApiError(401, "UNAUTHENTICATED", "Session expired"),
    );

    const user = setup();

    await beginCancellation(user);

    await user.click(
      screen.getByRole("button", {
        name: /confirm cancellation/i,
      }),
    );

    expect(
      await screen.findByRole("heading", {
        name: /welcome back/i,
      }),
    ).toBeVisible();

    expect(sessionStorage.getItem("ticketly.session")).toBeNull();
  });
});
