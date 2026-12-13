import { ADMIN_TOKEN } from "../../test/tokens";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import { AppRoutes } from "../../routes/AppRoutes";
import { AuthProvider } from "../../auth/AuthProvider";
import { listEvents } from "../../api/events.api";
import {
  createEvent,
  updateEvent,
  addSeats,
  deleteEvent,
} from "../../api/admin.api";
import { ApiError } from "../../api/client";
import type { Event } from "../../types/event.types";

vi.mock("../../api/events.api", () => ({
  listEvents: vi.fn(),
  searchEvents: vi.fn(),
  bookTickets: vi.fn(),
}));

vi.mock("../../api/admin.api", () => ({
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  addSeats: vi.fn(),
  deleteEvent: vi.fn(),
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

function setup(role = "ADMIN") {
  sessionStorage.setItem("ticketly.session", JSON.stringify({
    user: {
      id: "admin-1",
      name: "Demo Administrator",
      email: "admin@example.test",
      role,
    },
    token: ADMIN_TOKEN,
  }));

  const user = userEvent.setup();

  render(
    <MemoryRouter initialEntries={["/admin"]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );

  return user;
}

async function card() {
  return screen.findByRole("article", {
    name: "Manage Live Music",
  });
}

beforeEach(() => {
  sessionStorage.clear();
  vi.resetAllMocks();
  vi.mocked(listEvents).mockResolvedValue([event]);
});

describe("Administrator dashboard", () => {
  it("loads upcoming events and administrator navigation", async () => {
    setup();

    expect(await card()).toBeVisible();

    expect(screen.getByRole("link", {
      name: /^admin dashboard$/i,
    })).toBeVisible();

    expect(listEvents).toHaveBeenCalledWith(
      ADMIN_TOKEN,
      expect.anything(),
    );
  });

  it("prevents customers from accessing administration", async () => {
    setup("CUSTOMER");

    expect(await screen.findByRole("heading", {
      name: "Explore events",
    })).toBeVisible();

    expect(screen.queryByRole("link", {
      name: /^admin dashboard$/i,
    })).not.toBeInTheDocument();
  });

  it("validates event creation before submission", async () => {
    const user = setup();

    await user.click(screen.getByRole("button", {
      name: /^create event$/i,
    }));

    await user.click(screen.getByRole("button", {
      name: /^save event$/i,
    }));

    expect(await screen.findByRole("alert")).toBeVisible();
    expect(createEvent).not.toHaveBeenCalled();
  });

  it("creates an event with validated details", async () => {
    vi.mocked(createEvent).mockResolvedValueOnce(event);

    const user = setup();

    await user.click(screen.getByRole("button", {
      name: /^create event$/i,
    }));

    await user.type(screen.getByLabelText(/^event code/i), "MUSIC-02");
    await user.type(screen.getByLabelText(/^event name/i), "New Music");
    await user.type(screen.getByLabelText(/^venue/i), "Pune");
    await user.type(screen.getByLabelText(/^category/i), "Music");

    await user.type(
      screen.getByLabelText(/^start date and time/i),
      "2027-06-15T18:00",
    );

    await user.type(screen.getByLabelText(/^ticket price/i), "500");
    await user.type(screen.getByLabelText(/^available seats/i), "10");

    await user.click(screen.getByRole("button", {
      name: /^save event$/i,
    }));

    expect(await screen.findByText(
      "Event created successfully.",
    )).toBeVisible();

    expect(createEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        eventCode: "MUSIC-02",
        name: "New Music",
        ticketPricePaise: 50000,
        availableSeats: 10,
      }),
      ADMIN_TOKEN,
    );
  });

  it("edits an existing event", async () => {
    vi.mocked(updateEvent).mockResolvedValueOnce({
      ...event,
      name: "Updated Music",
    });

    const user = setup();

    await user.click(within(await card()).getByRole("button", {
      name: /^edit event$/i,
    }));

    const input = screen.getByLabelText(/^event name/i);

    await user.clear(input);
    await user.type(input, "Updated Music");

    await user.click(screen.getByRole("button", {
      name: /^save event$/i,
    }));

    expect(await screen.findByText(
      "Event updated successfully.",
    )).toBeVisible();

    expect(updateEvent).toHaveBeenCalledWith(
      event.id,
      expect.objectContaining({ name: "Updated Music" }),
      ADMIN_TOKEN,
    );
  });

  it("adds available ticket inventory", async () => {
    vi.mocked(addSeats).mockResolvedValueOnce({
      ...event,
      availableSeats: 30,
    });

    const user = setup();

    await user.click(within(await card()).getByRole("button", {
      name: /^add seats$/i,
    }));

    await user.type(
      screen.getByLabelText(/^additional seats/i),
      "20",
    );

    await user.click(screen.getByRole("button", {
      name: /^confirm seat addition$/i,
    }));

    expect(await screen.findByText(
      "Seats added successfully.",
    )).toBeVisible();

    expect(addSeats).toHaveBeenCalledWith(
      event.id,
      20,
      ADMIN_TOKEN,
    );
  });

  it("requires explicit confirmation before deletion", async () => {
    vi.mocked(deleteEvent).mockResolvedValueOnce(undefined);

    const user = setup();

    await user.click(within(await card()).getByRole("button", {
      name: /^delete event$/i,
    }));

    expect(deleteEvent).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", {
      name: /^confirm deletion$/i,
    }));

    expect(await screen.findByText(
      "Event deleted successfully.",
    )).toBeVisible();

    expect(deleteEvent).toHaveBeenCalledWith(event.id, ADMIN_TOKEN);
  });

  it("displays backend deletion conflicts", async () => {
    vi.mocked(deleteEvent).mockRejectedValueOnce(
      new ApiError(
        409,
        "EVENT_HAS_BOOKINGS",
        "Event has existing bookings",
      ),
    );

    const user = setup();

    await user.click(within(await card()).getByRole("button", {
      name: /^delete event$/i,
    }));

    await user.click(screen.getByRole("button", {
      name: /^confirm deletion$/i,
    }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Event has existing bookings",
    );

    expect(await card()).toBeVisible();
  });
});
