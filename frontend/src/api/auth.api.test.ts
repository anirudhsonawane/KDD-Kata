import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { login, register } from "./auth.api";

const fetchMock = vi.fn<typeof fetch>();

const customer = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Demo Customer",
  email: "customer@example.test",
  role: "CUSTOMER",
};

const session = {
  user: customer,
  token: "customer-jwt-token",
};

const credentials = {
  email: "customer@example.test",
  password: "secure-password-123",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

beforeEach(() => {
  fetchMock.mockReset();

  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Authentication API", () => {
  it("logs in through the backend authentication endpoint", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(session));

    const result = await login(credentials);

    expect(result).toEqual(session);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/login",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(credentials),
      }),
    );
  });

  it("registers a customer through the backend endpoint", async () => {
    const registration = {
      name: "Demo Customer",
      ...credentials,
    };

    fetchMock.mockResolvedValueOnce(jsonResponse(session, 201));

    const result = await register(registration);

    expect(result).toEqual(session);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/register",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(registration),
      }),
    );
  });

  it("does not send confirmation passwords or requested roles", async () => {
    const registration = {
      name: "Demo Customer",
      ...credentials,
      confirmPassword: credentials.password,
      role: "ADMIN",
    };

    fetchMock.mockResolvedValueOnce(jsonResponse(session, 201));

    await register(registration);

    const [, options] = fetchMock.mock.calls[0];

    expect(JSON.parse(String(options?.body))).toEqual({
      name: registration.name,
      email: registration.email,
      password: registration.password,
    });
  });

  it("preserves invalid credential errors", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          error: {
            code: "INVALID_CREDENTIALS",
            message: "Invalid email or password",
          },
        },
        401,
      ),
    );

    await expect(login(credentials)).rejects.toMatchObject({
      status: 401,
      code: "INVALID_CREDENTIALS",
    });
  });

  it("preserves duplicate registration errors", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          error: {
            code: "EMAIL_EXISTS",
            message: "Email is already registered",
          },
        },
        409,
      ),
    );

    await expect(
      register({
        name: "Demo Customer",
        ...credentials,
      }),
    ).rejects.toMatchObject({
      status: 409,
      code: "EMAIL_EXISTS",
    });
  });

  it("returns administrator sessions without changing the role", async () => {
    const adminSession = {
      user: {
        ...customer,
        role: "ADMIN",
      },
      token: "admin-jwt-token",
    };

    fetchMock.mockResolvedValueOnce(jsonResponse(adminSession));

    const result = await login(credentials);

    expect(result.user.role).toBe("ADMIN");

    expect(result.token).toBe("admin-jwt-token");
  });
});
