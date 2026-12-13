import { beforeEach, describe, expect, it, vi } from "vitest";

import { render, screen, waitFor } from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { MemoryRouter } from "react-router-dom";

import { LoginPage } from "./LoginPage";

import { login } from "../../api/auth.api";

import { ApiError } from "../../api/client";

import type { AuthSession } from "../../types/auth.types";

vi.mock("../../api/auth.api", () => ({
  login: vi.fn(),
}));

const loginMock = vi.mocked(login);

const session: AuthSession = {
  user: {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Demo Customer",
    email: "customer@example.test",
    role: "CUSTOMER",
  },
  token: "customer-jwt-token",
};

function renderLoginPage() {
  const user = userEvent.setup();

  const onAuthenticated = vi.fn();

  render(
    <MemoryRouter>
      <LoginPage onAuthenticated={onAuthenticated} />
    </MemoryRouter>,
  );

  return {
    user,
    onAuthenticated,
  };
}

async function fillCredentials(
  user: ReturnType<typeof userEvent.setup>,
  email = "customer@example.test",
  password = "secure-password-123",
) {
  await user.type(screen.getByLabelText(/^email address/i), email);

  await user.type(screen.getByLabelText(/^password/i), password);
}

beforeEach(() => {
  loginMock.mockReset();
});

describe("LoginPage", () => {
  it("renders an accessible login form", () => {
    renderLoginPage();

    expect(
      screen.getByRole("heading", {
        name: /welcome back/i,
      }),
    ).toBeVisible();

    expect(screen.getByLabelText(/^email address/i)).toHaveAttribute(
      "type",
      "email",
    );

    expect(screen.getByLabelText(/^password/i)).toHaveAttribute(
      "type",
      "password",
    );

    expect(
      screen.getByRole("button", {
        name: /^sign in$/i,
      }),
    ).toBeEnabled();
  });

  it("provides navigation to registration", () => {
    renderLoginPage();

    expect(
      screen.getByRole("link", {
        name: /create an account/i,
      }),
    ).toHaveAttribute("href", "/register");
  });

  it("validates required fields before making an API request", async () => {
    const { user } = renderLoginPage();

    await user.click(
      screen.getByRole("button", {
        name: /^sign in$/i,
      }),
    );

    expect(screen.getByText("Email address is required.")).toBeVisible();

    expect(screen.getByText("Password is required.")).toBeVisible();

    expect(loginMock).not.toHaveBeenCalled();
  });

  it("rejects invalid email addresses", async () => {
    const { user } = renderLoginPage();

    await fillCredentials(user, "invalid-email");

    await user.click(
      screen.getByRole("button", {
        name: /^sign in$/i,
      }),
    );

    expect(screen.getByText("Enter a valid email address.")).toBeVisible();

    expect(loginMock).not.toHaveBeenCalled();
  });

  it("toggles password visibility", async () => {
    const { user } = renderLoginPage();

    const password = screen.getByLabelText(/^password/i);

    await user.type(password, "secure-password");

    await user.click(
      screen.getByRole("button", {
        name: /show password/i,
      }),
    );

    expect(password).toHaveAttribute("type", "text");

    expect(password).toHaveValue("secure-password");

    await user.click(
      screen.getByRole("button", {
        name: /hide password/i,
      }),
    );

    expect(password).toHaveAttribute("type", "password");
  });

  it("authenticates a customer using the login API", async () => {
    loginMock.mockResolvedValueOnce(session);

    const { user, onAuthenticated } = renderLoginPage();

    await fillCredentials(user);

    await user.click(
      screen.getByRole("button", {
        name: /^sign in$/i,
      }),
    );

    await waitFor(() => {
      expect(onAuthenticated).toHaveBeenCalledWith(session);
    });

    expect(loginMock).toHaveBeenCalledTimes(1);

    expect(loginMock.mock.calls[0]?.[0]).toEqual({
      email: "customer@example.test",
      password: "secure-password-123",
    });
  });

  it("normalizes email without modifying the password", async () => {
    loginMock.mockResolvedValueOnce(session);

    const { user } = renderLoginPage();

    await fillCredentials(user, "CUSTOMER@example.test", " secure-password ");

    await user.click(
      screen.getByRole("button", {
        name: /^sign in$/i,
      }),
    );

    await waitFor(() => {
      expect(loginMock.mock.calls[0]?.[0]).toEqual({
        email: "customer@example.test",
        password: " secure-password ",
      });
    });
  });

  it("displays loading and prevents duplicate submissions", async () => {
    let resolveLogin!: (value: AuthSession) => void;

    loginMock.mockImplementationOnce(
      () =>
        new Promise<AuthSession>((resolve) => {
          resolveLogin = resolve;
        }),
    );

    const { user, onAuthenticated } = renderLoginPage();

    await fillCredentials(user);

    const submit = screen.getByRole("button", {
      name: /^sign in$/i,
    });

    await user.click(submit);

    expect(submit).toBeDisabled();

    expect(submit).toHaveAttribute("aria-busy", "true");

    await user.click(submit);

    expect(loginMock).toHaveBeenCalledTimes(1);

    resolveLogin(session);

    await waitFor(() => {
      expect(onAuthenticated).toHaveBeenCalledWith(session);

      expect(submit).toBeEnabled();
    });
  });

  it("displays invalid credential errors", async () => {
    loginMock.mockRejectedValueOnce(
      new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password"),
    );

    const { user, onAuthenticated } = renderLoginPage();

    await fillCredentials(user);

    await user.click(
      screen.getByRole("button", {
        name: /^sign in$/i,
      }),
    );

    const alert = await screen.findByRole("alert");

    expect(alert).toHaveTextContent("Invalid email or password");

    expect(onAuthenticated).not.toHaveBeenCalled();

    expect(
      screen.getByRole("button", {
        name: /^sign in$/i,
      }),
    ).toBeEnabled();
  });

  it("displays network errors and permits retrying", async () => {
    loginMock.mockRejectedValueOnce(
      new ApiError(
        0,
        "NETWORK_ERROR",
        "Unable to connect to the server. Please try again.",
      ),
    );

    loginMock.mockResolvedValueOnce(session);

    const { user, onAuthenticated } = renderLoginPage();

    await fillCredentials(user);

    await user.click(
      screen.getByRole("button", {
        name: /^sign in$/i,
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to connect to the server",
    );

    await user.click(
      screen.getByRole("button", {
        name: /^sign in$/i,
      }),
    );

    await waitFor(() => {
      expect(onAuthenticated).toHaveBeenCalledWith(session);

      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    expect(loginMock).toHaveBeenCalledTimes(2);
  });

  it("preserves administrator authentication sessions", async () => {
    const adminSession: AuthSession = {
      user: {
        ...session.user,
        role: "ADMIN",
      },
      token: "admin-jwt-token",
    };

    loginMock.mockResolvedValueOnce(adminSession);

    const { user, onAuthenticated } = renderLoginPage();

    await fillCredentials(user);

    await user.click(
      screen.getByRole("button", {
        name: /^sign in$/i,
      }),
    );

    await waitFor(() => {
      expect(onAuthenticated).toHaveBeenCalledWith(adminSession);
    });
  });
});
