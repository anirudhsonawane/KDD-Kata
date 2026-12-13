import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { act, render, screen } from "@testing-library/react";

import { AuthProvider } from "./AuthProvider";
import { useAuth } from "./auth.context";
import { makeTestToken } from "../test/tokens";

const key = "ticketly.session";

const user = {
  id: "customer-1",
  name: "Test Customer",
  email: "customer@example.test",
  role: "CUSTOMER",
};

function storeSession(token: string) {
  sessionStorage.setItem(key, JSON.stringify({ user, token }));
}

function Probe() {
  const { session } = useAuth();

  return <p>{session ? "Signed in" : "Signed out"}</p>;
}

function setup() {
  return render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
}

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  sessionStorage.clear();
});

describe("Session lifetime", () => {
  it("restores a session with an unexpired token", () => {
    storeSession(makeTestToken());

    setup();

    expect(screen.getByText("Signed in")).toBeVisible();
  });

  it("rejects and removes an expired token", () => {
    storeSession(
      makeTestToken(Math.floor(Date.now() / 1000) - 60),
    );

    setup();

    expect(screen.getByText("Signed out")).toBeVisible();
    expect(sessionStorage.getItem(key)).toBeNull();
  });

  it("rejects malformed JWTs", () => {
    storeSession("invalid-token");

    setup();

    expect(screen.getByText("Signed out")).toBeVisible();
    expect(sessionStorage.getItem(key)).toBeNull();
  });

  it("removes corrupted stored session data", () => {
    sessionStorage.setItem(key, "{invalid");

    setup();

    expect(screen.getByText("Signed out")).toBeVisible();
    expect(sessionStorage.getItem(key)).toBeNull();
  });

  it("signs out automatically when a token expires", () => {
    vi.useFakeTimers();

    vi.setSystemTime(new Date("2026-12-13T10:00:00Z"));

    storeSession(
      makeTestToken(Math.floor(Date.now() / 1000) + 2),
    );

    setup();

    expect(screen.getByText("Signed in")).toBeVisible();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByText("Signed out")).toBeVisible();
    expect(sessionStorage.getItem(key)).toBeNull();
  });
});
