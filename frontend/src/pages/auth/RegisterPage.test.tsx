import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import { RegisterPage } from "./RegisterPage";
import { register } from "../../api/auth.api";
import { ApiError } from "../../api/client";
import type { AuthSession } from "../../types/auth.types";

vi.mock("../../api/auth.api", () => ({
  register: vi.fn(),
}));

const registerMock = vi.mocked(register);

const session: AuthSession = {
  user: {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Demo Customer",
    email: "customer@example.test",
    role: "CUSTOMER",
  },
  token: "customer-token",
};

function setup() {
  const user = userEvent.setup();
  const onAuthenticated = vi.fn();

  render(
    <MemoryRouter>
      <RegisterPage onAuthenticated={onAuthenticated} />
    </MemoryRouter>,
  );

  return { user, onAuthenticated };
}

function submitButton() {
  return screen.getByRole("button", {
    name: /^create account$/i,
  });
}

async function fillForm(
  user: ReturnType<typeof userEvent.setup>,
  confirmation = "secure-password",
) {
  await user.type(screen.getByLabelText(/^full name/i), "Demo Customer");

  await user.type(
    screen.getByLabelText(/^email address/i),
    "CUSTOMER@example.test",
  );

  await user.type(screen.getByLabelText(/^password/i), "secure-password");

  await user.type(screen.getByLabelText(/^confirm password/i), confirmation);
}

beforeEach(() => {
  registerMock.mockReset();
});

describe("RegisterPage", () => {
  it("renders the registration form", () => {
    setup();

    expect(screen.getByLabelText(/^full name/i)).toBeVisible();
    expect(screen.getByLabelText(/^email address/i)).toBeVisible();
    expect(screen.getByLabelText(/^password/i)).toBeVisible();
    expect(screen.getByLabelText(/^confirm password/i)).toBeVisible();
    expect(submitButton()).toBeEnabled();
  });

  it("provides navigation to login", () => {
    setup();

    expect(screen.getByRole("link", { name: /^sign in$/i })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("validates required fields before registration", async () => {
    const { user } = setup();

    await user.click(submitButton());

    expect(screen.getByText("Full name is required.")).toBeVisible();
    expect(screen.getByText("Email address is required.")).toBeVisible();
    expect(screen.getByText("Password is required.")).toBeVisible();
    expect(screen.getByText("Confirm your password.")).toBeVisible();

    expect(registerMock).not.toHaveBeenCalled();
  });

  it("rejects mismatched passwords", async () => {
    const { user } = setup();

    await fillForm(user, "different-password");
    await user.click(submitButton());

    expect(screen.getByText("Passwords do not match.")).toBeVisible();
    expect(registerMock).not.toHaveBeenCalled();
  });

  it("registers a customer using normalized credentials", async () => {
    registerMock.mockResolvedValueOnce(session);

    const { user, onAuthenticated } = setup();

    await fillForm(user);
    await user.click(submitButton());

    await waitFor(() => {
      expect(onAuthenticated).toHaveBeenCalledWith(session);
    });

    expect(registerMock.mock.calls[0]?.[0]).toEqual({
      name: "Demo Customer",
      email: "customer@example.test",
      password: "secure-password",
    });
  });

  it("displays duplicate email errors", async () => {
    registerMock.mockRejectedValueOnce(
      new ApiError(409, "EMAIL_EXISTS", "Email is already registered"),
    );

    const { user, onAuthenticated } = setup();

    await fillForm(user);
    await user.click(submitButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Email is already registered",
    );

    expect(onAuthenticated).not.toHaveBeenCalled();
  });

  it("prevents duplicate submissions while registering", async () => {
    let resolveRegistration!: (value: AuthSession) => void;

    registerMock.mockImplementationOnce(
      () =>
        new Promise<AuthSession>((resolve) => {
          resolveRegistration = resolve;
        }),
    );

    const { user, onAuthenticated } = setup();

    await fillForm(user);

    const submit = submitButton();

    await user.click(submit);

    expect(submit).toBeDisabled();
    expect(submit).toHaveAttribute("aria-busy", "true");

    await user.click(submit);
    expect(registerMock).toHaveBeenCalledTimes(1);

    resolveRegistration(session);

    await waitFor(() => {
      expect(onAuthenticated).toHaveBeenCalledWith(session);
      expect(submit).toBeEnabled();
    });
  });

  it("toggles password visibility", async () => {
    const { user } = setup();

    const password = screen.getByLabelText(/^password/i);

    await user.click(screen.getByRole("button", { name: /^show password$/i }));

    expect(password).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: /^hide password$/i }));

    expect(password).toHaveAttribute("type", "password");
  });
});
