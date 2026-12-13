import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { EventCard } from "./EventCard";

const event = {
  id: "11111111-1111-4111-8111-111111111111",
  eventCode: "MUSIC-01",
  name: "The Sound of Midnight",
  venue: "Pune, Maharashtra",
  category: "Music",
  startsAt: "2027-01-16T13:30:00.000Z",
  ticketPricePaise: 79900,
  availableSeats: 42,
  createdAt: "2026-12-13T07:00:00.000Z",
  updatedAt: "2026-12-13T07:00:00.000Z",
};

describe("EventCard", () => {
  it("renders the event name as an accessible heading", () => {
    render(<EventCard event={event} onView={vi.fn()} />);

    expect(
      screen.getByRole("heading", {
        name: "The Sound of Midnight",
      }),
    ).toBeVisible();
  });

  it("renders the event venue", () => {
    render(<EventCard event={event} onView={vi.fn()} />);

    expect(screen.getByText("Pune, Maharashtra")).toBeVisible();
  });

  it("renders the event category", () => {
    render(<EventCard event={event} onView={vi.fn()} />);

    expect(screen.getByText("Music")).toBeVisible();
  });

  it("renders a semantic event date", () => {
    render(<EventCard event={event} onView={vi.fn()} />);

    const time = screen.getByTestId("event-date");

    expect(time.tagName).toBe("TIME");

    expect(time).toHaveAttribute("datetime", event.startsAt);
  });

  it("formats integer paise as Indian rupees", () => {
    render(<EventCard event={event} onView={vi.fn()} />);

    expect(screen.getByText("₹799")).toBeVisible();
  });

  it("preserves fractional rupee values", () => {
    render(
      <EventCard
        event={{
          ...event,
          ticketPricePaise: 79950,
        }}
        onView={vi.fn()}
      />,
    );

    expect(screen.getByText("₹799.50")).toBeVisible();
  });

  it("supports zero-priced events", () => {
    render(
      <EventCard
        event={{
          ...event,
          ticketPricePaise: 0,
        }}
        onView={vi.fn()}
      />,
    );

    expect(screen.getByText("₹0")).toBeVisible();
  });

  it("renders the available ticket count", () => {
    render(<EventCard event={event} onView={vi.fn()} />);

    expect(screen.getByText("42 tickets left")).toBeVisible();
  });

  it.each([
    [0, "Sold out"],
    [1, "Few tickets left"],
    [9, "Few tickets left"],
    [10, "Available"],
    [42, "Available"],
  ])(
    "renders the correct status for %i available seats",
    (availableSeats, expectedStatus) => {
      render(
        <EventCard
          event={{
            ...event,
            availableSeats,
          }}
          onView={vi.fn()}
        />,
      );

      expect(screen.getByText(expectedStatus)).toBeVisible();
    },
  );

  it("calls the view handler with the event identifier", async () => {
    const user = userEvent.setup();
    const onView = vi.fn();

    render(<EventCard event={event} onView={onView} />);

    await user.click(
      screen.getByRole("button", {
        name: /view event/i,
      }),
    );

    expect(onView).toHaveBeenCalledTimes(1);

    expect(onView).toHaveBeenCalledWith(event.id);
  });

  it("allows customers to view sold-out events", async () => {
    const user = userEvent.setup();
    const onView = vi.fn();

    render(
      <EventCard
        event={{
          ...event,
          availableSeats: 0,
        }}
        onView={onView}
      />,
    );

    const button = screen.getByRole("button", {
      name: /view event/i,
    });

    expect(button).toBeEnabled();

    await user.click(button);

    expect(onView).toHaveBeenCalledWith(event.id);
  });

  it("supports keyboard navigation", async () => {
    const user = userEvent.setup();
    const onView = vi.fn();

    render(<EventCard event={event} onView={onView} />);

    await user.tab();

    expect(
      screen.getByRole("button", {
        name: /view event/i,
      }),
    ).toHaveFocus();

    await user.keyboard("{Enter}");

    expect(onView).toHaveBeenCalledWith(event.id);
  });
});
