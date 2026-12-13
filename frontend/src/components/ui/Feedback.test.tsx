import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { StatusBadge } from "./StatusBadge";
import { Alert } from "./Alert";
import { LoadingIndicator } from "./LoadingIndicator";
import { EmptyState } from "./EmptyState";
import { Button } from "./Button";

describe("StatusBadge", () => {
  it.each([
    ["confirmed", "Confirmed"],
    ["cancelled", "Cancelled"],
    ["available", "Available"],
    ["low-inventory", "Few tickets left"],
    ["sold-out", "Sold out"],
  ] as const)("renders the %s status", (status, label) => {
    render(<StatusBadge status={status} />);

    expect(screen.getByText(label)).toBeVisible();

    expect(screen.getByText(label)).toHaveAttribute("data-status", status);
  });

  it("preserves custom class names", () => {
    render(<StatusBadge status="confirmed" className="custom-badge" />);

    expect(screen.getByText("Confirmed")).toHaveClass("custom-badge");
  });
});

describe("Alert", () => {
  it("announces errors using the alert role", () => {
    render(
      <Alert variant="error" title="Booking failed">
        Not enough available tickets.
      </Alert>,
    );

    const alert = screen.getByRole("alert");

    expect(alert).toHaveTextContent("Booking failed");

    expect(alert).toHaveTextContent("Not enough available tickets.");
  });

  it.each(["success", "warning", "info"] as const)(
    "renders %s feedback using the status role",
    (variant) => {
      render(<Alert variant={variant}>Feedback message</Alert>);

      const status = screen.getByRole("status");

      expect(status).toHaveTextContent("Feedback message");

      expect(status).toHaveAttribute("data-variant", variant);
    },
  );

  it("preserves custom class names", () => {
    render(
      <Alert variant="info" className="custom-alert">
        Booking information
      </Alert>,
    );

    expect(screen.getByRole("status")).toHaveClass("custom-alert");
  });
});

describe("LoadingIndicator", () => {
  it("renders the default loading message", () => {
    render(<LoadingIndicator />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading...");
  });

  it("supports a custom loading message", () => {
    render(<LoadingIndicator label="Loading events..." />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading events...");
  });

  it("preserves custom class names", () => {
    render(<LoadingIndicator className="custom-loader" />);

    expect(screen.getByRole("status")).toHaveClass("custom-loader");
  });
});

describe("EmptyState", () => {
  it("renders an accessible heading", () => {
    render(<EmptyState title="No bookings yet" />);

    expect(
      screen.getByRole("heading", {
        name: "No bookings yet",
      }),
    ).toBeVisible();
  });

  it("renders the provided description", () => {
    render(
      <EmptyState
        title="No bookings yet"
        description="Explore upcoming events."
      />,
    );

    expect(screen.getByText("Explore upcoming events.")).toBeVisible();
  });

  it("supports an optional interactive action", async () => {
    const user = userEvent.setup();
    const onExplore = vi.fn();

    render(
      <EmptyState
        title="No bookings yet"
        action={<Button onClick={onExplore}>Explore events</Button>}
      />,
    );

    await user.click(
      screen.getByRole("button", {
        name: "Explore events",
      }),
    );

    expect(onExplore).toHaveBeenCalledTimes(1);
  });

  it("does not render an action when none is provided", () => {
    render(<EmptyState title="No matching events" />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
