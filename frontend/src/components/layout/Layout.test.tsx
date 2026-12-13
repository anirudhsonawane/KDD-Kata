import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { MemoryRouter, Route, Routes } from "react-router-dom";

import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { AppLayout } from "./AppLayout";

const customer = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Demo Customer",
  email: "customer@example.test",
  role: "CUSTOMER" as const,
};

/* ========================================
   NAVBAR TESTS
   ======================================== */

describe("Navbar", () => {
  it("renders the official Ticketly logo", () => {
    render(
      <MemoryRouter>
        <Navbar user={null} />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("img", {
        name: "Ticketly",
      }),
    ).toHaveAttribute("src", "/ticketly-favicon.svg");
  });

  it("renders exactly one brand wordmark", () => {
    render(
      <MemoryRouter>
        <Navbar user={null} />
      </MemoryRouter>,
    );

    expect(
      screen.getAllByText("ticketly.", {
        exact: true,
      }),
    ).toHaveLength(1);
  });

  it("renders an accessible navigation landmark", () => {
    render(
      <MemoryRouter>
        <Navbar user={null} />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("navigation", {
        name: "Primary navigation",
      }),
    ).toBeInTheDocument();
  });

  it("provides navigation to event discovery", () => {
    render(
      <MemoryRouter>
        <Navbar user={customer} />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("link", {
        name: "Explore events",
      }),
    ).toHaveAttribute("href", "/events");
  });

  it("provides booking navigation for customers", () => {
    render(
      <MemoryRouter>
        <Navbar user={customer} />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("link", {
        name: "My bookings",
      }),
    ).toHaveAttribute("href", "/bookings");
  });

  it("does not expose booking navigation to guests", () => {
    render(
      <MemoryRouter>
        <Navbar user={null} />
      </MemoryRouter>,
    );

    expect(
      screen.queryByRole("link", {
        name: "My bookings",
      }),
    ).not.toBeInTheDocument();
  });

  it("provides a sign-in link for guests", () => {
    render(
      <MemoryRouter>
        <Navbar user={null} />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("link", {
        name: "Sign in",
      }),
    ).toHaveAttribute("href", "/login");
  });

  it("marks the current navigation route", () => {
    render(
      <MemoryRouter initialEntries={["/events"]}>
        <Navbar user={customer} />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("link", {
        name: "Explore events",
      }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("opens the authenticated account panel", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <Navbar user={customer} />
      </MemoryRouter>,
    );

    const account = screen.getByRole("button", {
      name: "Account",
    });

    expect(account).toHaveAttribute("aria-expanded", "false");

    await user.click(account);

    expect(account).toHaveAttribute("aria-expanded", "true");

    expect(screen.getByText("Demo Customer")).toBeVisible();

    expect(screen.getByText("customer@example.test")).toBeVisible();
  });

  it("closes the account panel when Escape is pressed", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <Navbar user={customer} />
      </MemoryRouter>,
    );

    const account = screen.getByRole("button", {
      name: "Account",
    });

    await user.click(account);

    await user.keyboard("{Escape}");

    expect(account).toHaveAttribute("aria-expanded", "false");

    expect(screen.queryByText("customer@example.test")).not.toBeInTheDocument();
  });

  it("invokes the supplied sign-out handler", async () => {
    const user = userEvent.setup();
    const onSignOut = vi.fn();

    render(
      <MemoryRouter>
        <Navbar user={customer} onSignOut={onSignOut} />
      </MemoryRouter>,
    );

    await user.click(
      screen.getByRole("button", {
        name: "Account",
      }),
    );

    await user.click(
      screen.getByRole("button", {
        name: "Sign out",
      }),
    );

    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it("supports expanding and collapsing mobile navigation", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <Navbar user={customer} />
      </MemoryRouter>,
    );

    const toggle = screen.getByRole("button", {
      name: "Toggle navigation",
    });

    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("navigates to the booking route", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={["/events"]}>
        <Navbar user={customer} />

        <Routes>
          <Route path="/events" element={<h1>Explore page</h1>} />

          <Route path="/bookings" element={<h1>Bookings page</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(
      screen.getByRole("link", {
        name: "My bookings",
      }),
    );

    expect(
      screen.getByRole("heading", {
        name: "Bookings page",
      }),
    ).toBeVisible();
  });
});

/* ========================================
   FOOTER TESTS
   ======================================== */

describe("Footer", () => {
  it("renders a semantic footer landmark", () => {
    render(
      <MemoryRouter>
        <Footer user={null} />
      </MemoryRouter>,
    );

    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });

  it("renders the Ticketly brand", () => {
    render(
      <MemoryRouter>
        <Footer user={null} />
      </MemoryRouter>,
    );

    expect(screen.getByText("Ticketly")).toBeVisible();
  });

  it("renders the current copyright year", () => {
    render(
      <MemoryRouter>
        <Footer user={null} />
      </MemoryRouter>,
    );

    const year = new Date().getFullYear();

    expect(screen.getByText(`© ${year} Ticketly`)).toBeVisible();
  });

  it("provides event discovery navigation", () => {
    render(
      <MemoryRouter>
        <Footer user={null} />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("link", {
        name: "Discover events",
      }),
    ).toHaveAttribute("href", "/events");
  });

  it("provides booking navigation for customers", () => {
    render(
      <MemoryRouter>
        <Footer user={customer} />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("link", {
        name: "My bookings",
      }),
    ).toHaveAttribute("href", "/bookings");
  });

  it("hides booking navigation for guests", () => {
    render(
      <MemoryRouter>
        <Footer user={null} />
      </MemoryRouter>,
    );

    expect(
      screen.queryByRole("link", {
        name: "My bookings",
      }),
    ).not.toBeInTheDocument();
  });
});

/* ========================================
   APPLICATION LAYOUT TESTS
   ======================================== */

describe("AppLayout", () => {
  it("renders page content inside the main landmark", () => {
    render(
      <MemoryRouter>
        <AppLayout user={customer}>
          <h1>Upcoming events</h1>
        </AppLayout>
      </MemoryRouter>,
    );

    const main = screen.getByRole("main");

    expect(
      within(main).getByRole("heading", {
        name: "Upcoming events",
      }),
    ).toBeVisible();
  });

  it("renders the application header and footer", () => {
    render(
      <MemoryRouter>
        <AppLayout user={customer}>
          <h1>Upcoming events</h1>
        </AppLayout>
      </MemoryRouter>,
    );

    expect(screen.getByRole("banner")).toBeInTheDocument();

    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });

  it("provides a skip link to the main content", () => {
    render(
      <MemoryRouter>
        <AppLayout user={customer}>
          <h1>Upcoming events</h1>
        </AppLayout>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("link", {
        name: "Skip to main content",
      }),
    ).toHaveAttribute("href", "#main-content");

    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  });

  it("supports route outlet rendering", () => {
    render(
      <MemoryRouter initialEntries={["/events"]}>
        <Routes>
          <Route element={<AppLayout user={customer} />}>
            <Route path="/events" element={<h1>Event discovery</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(
      within(screen.getByRole("main")).getByRole("heading", {
        name: "Event discovery",
      }),
    ).toBeVisible();
  });
});
