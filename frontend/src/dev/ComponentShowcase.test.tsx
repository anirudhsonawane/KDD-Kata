import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";

import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import { ComponentShowcase } from "./ComponentShowcase";

function renderShowcase() {
  return render(
    <MemoryRouter initialEntries={["/events"]}>
      <ComponentShowcase />
    </MemoryRouter>,
  );
}

describe("ComponentShowcase", () => {
  it("renders the event discovery hero", () => {
    renderShowcase();

    expect(
      screen.getByRole("heading", {
        name: /get out.*get in.*live more/i,
      }),
    ).toBeVisible();
  });

  it("renders three sample event cards", () => {
    renderShowcase();

    expect(screen.getAllByRole("article")).toHaveLength(3);
  });

  it("filters events by their name", async () => {
    const user = userEvent.setup();

    renderShowcase();

    await user.type(
      screen.getByRole("textbox", {
        name: "Search events",
      }),
      "midnight",
    );

    expect(screen.getAllByRole("article")).toHaveLength(1);

    expect(
      screen.getByRole("heading", {
        name: "The Sound of Midnight",
      }),
    ).toBeVisible();
  });

  it("filters events by category", async () => {
    const user = userEvent.setup();

    renderShowcase();

    await user.selectOptions(
      screen.getByRole("combobox", {
        name: "Category",
      }),
      "Technology",
    );

    expect(screen.getAllByRole("article")).toHaveLength(1);

    expect(
      screen.getByRole("heading", {
        name: "Future Forward 2027",
      }),
    ).toBeVisible();
  });

  it("renders an empty state for unmatched searches", async () => {
    const user = userEvent.setup();

    renderShowcase();

    await user.type(
      screen.getByRole("textbox", {
        name: "Search events",
      }),
      "nonexistent event",
    );

    expect(
      screen.getByRole("heading", {
        name: "No matching events",
      }),
    ).toBeVisible();

    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });

  it("navigates to an event detail preview", async () => {
    const user = userEvent.setup();

    renderShowcase();

    await user.click(
      screen.getByRole("button", {
        name: "View event: The Sound of Midnight",
      }),
    );

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "The Sound of Midnight",
      }),
    ).toBeVisible();
  });

  it("navigates to the bookings preview", async () => {
    const user = userEvent.setup();

    renderShowcase();

    const navigation = screen.getByRole("navigation", {
      name: "Primary navigation",
    });

    await user.click(
      within(navigation).getByRole("link", {
        name: "My bookings",
      }),
    );

    expect(
      screen.getByRole("heading", {
        name: "My bookings",
        level: 1,
      }),
    ).toBeVisible();
  });

  it("supports switching to guest preview", async () => {
    const user = userEvent.setup();

    renderShowcase();

    await user.click(
      screen.getByRole("button", {
        name: "Preview guest",
      }),
    );

    const navigation = screen.getByRole("navigation", {
      name: "Primary navigation",
    });

    expect(
      within(navigation).queryByRole("link", {
        name: "My bookings",
      }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Preview customer",
      }),
    ).toBeVisible();
  });
});
