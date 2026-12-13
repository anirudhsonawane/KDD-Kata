import { CUSTOMER_TOKEN, ADMIN_TOKEN } from "../test/tokens";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import { AppRoutes } from "./AppRoutes";
import { AuthProvider } from "../auth/AuthProvider";
import { login } from "../api/auth.api";
import type { AuthSession } from "../types/auth.types";

vi.mock("../api/auth.api", () => ({
  login: vi.fn(),
  register: vi.fn(),
}));

const customer: AuthSession = {
  user: {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Demo Customer",
    email: "customer@example.test",
    role: "CUSTOMER",
  },
  token: CUSTOMER_TOKEN,
};

const admin: AuthSession = {
  user: {
    ...customer.user,
    role: "ADMIN",
  },
  token: ADMIN_TOKEN,
};

function setup(path: string, session?: AuthSession) {
  if (session) {
    sessionStorage.setItem("ticketly.session", JSON.stringify(session));
  }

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
  vi.mocked(login).mockReset();
});

describe("Application authentication routing", () => {
  it("redirects unauthenticated event access to login", async () => {
    setup("/events");

    expect(
      await screen.findByRole("heading", {
        name: /welcome back/i,
      }),
    ).toBeVisible();
  });

  it("protects booking history from guests", async () => {
    setup("/bookings");

    expect(
      await screen.findByRole("heading", {
        name: /welcome back/i,
      }),
    ).toBeVisible();
  });

  it("authenticates customers and opens event discovery", async () => {
    vi.mocked(login).mockResolvedValueOnce(customer);

    const user = setup("/login");

    await user.type(
      screen.getByLabelText(/^email address/i),
      customer.user.email,
    );

    await user.type(screen.getByLabelText(/^password/i), "secure-password");

    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(
      await screen.findByRole("heading", {
        name: "Explore events",
      }),
    ).toBeVisible();

    expect(JSON.parse(sessionStorage.getItem("ticketly.session")!)).toEqual(
      customer,
    );
  });

  it("restores an existing customer session", async () => {
    setup("/bookings", customer);

    expect(
      await screen.findByRole("heading", {
        name: "My bookings",
      }),
    ).toBeVisible();
  });

  it("allows administrators to access their dashboard", async () => {
    setup("/admin", admin);

    expect(
      await screen.findByRole("heading", {
        name: "Administrator dashboard",
      }),
    ).toBeVisible();
  });

  it("prevents customers from accessing administrator routes", async () => {
    setup("/admin", customer);

    expect(
      await screen.findByRole("heading", {
        name: "Explore events",
      }),
    ).toBeVisible();

    expect(
      screen.queryByRole("heading", {
        name: "Administrator dashboard",
      }),
    ).not.toBeInTheDocument();
  });

  it("clears the session when signing out", async () => {
    const user = setup("/events", customer);

    const header = within(screen.getByRole("banner"));

    await user.click(header.getByRole("button", { name: "Account" }));

    await user.click(header.getByRole("button", { name: "Sign out" }));

    expect(
      await screen.findByRole("heading", {
        name: /welcome back/i,
      }),
    ).toBeVisible();

    expect(sessionStorage.getItem("ticketly.session")).toBeNull();
  });

  it("rejects corrupted stored sessions", async () => {
    sessionStorage.setItem("ticketly.session", "{invalid");

    setup("/events");

    expect(
      await screen.findByRole("heading", {
        name: /welcome back/i,
      }),
    ).toBeVisible();
  });
});
