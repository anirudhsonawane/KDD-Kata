import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { apiRequest, ApiError } from "./client";

const fetchMock = vi.fn<typeof fetch>();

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

describe("API client", () => {
  it("returns the parsed JSON response", async () => {
    const events = [
      {
        id: "event-1",
        name: "Live Music",
      },
    ];

    fetchMock.mockResolvedValueOnce(jsonResponse(events));

    const result = await apiRequest("/api/events");

    expect(result).toEqual(events);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/events",
      expect.objectContaining({
        method: "GET",
      }),
    );
  });

  it("serializes request bodies as JSON", async () => {
    const credentials = {
      email: "customer@example.test",
      password: "secure-password",
    };

    fetchMock.mockResolvedValueOnce(jsonResponse({ token: "test-token" }));

    await apiRequest("/api/auth/login", {
      method: "POST",
      body: credentials,
    });

    const [, options] = fetchMock.mock.calls[0];

    const headers = new Headers(options?.headers);

    expect(options?.method).toBe("POST");

    expect(options?.body).toBe(JSON.stringify(credentials));

    expect(headers.get("Content-Type")).toBe("application/json");
  });

  it("includes a supplied bearer token", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([]));

    await apiRequest("/api/bookings", {
      token: "customer-token",
    });

    const [, options] = fetchMock.mock.calls[0];

    const headers = new Headers(options?.headers);

    expect(headers.get("Authorization")).toBe("Bearer customer-token");
  });

  it("omits authorization when no token is supplied", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ token: "test-token" }));

    await apiRequest("/api/auth/login", {
      method: "POST",
      body: {
        email: "customer@example.test",
        password: "secure-password",
      },
    });

    const [, options] = fetchMock.mock.calls[0];

    const headers = new Headers(options?.headers);

    expect(headers.has("Authorization")).toBe(false);
  });

  it("preserves structured API errors", async () => {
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

    await expect(
      apiRequest("/api/auth/login", {
        method: "POST",
        body: {},
      }),
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password",
    });
  });

  it("preserves server validation details", async () => {
    const details = [
      {
        path: ["email"],
        message: "Invalid email address",
      },
    ];

    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid request",
            details,
          },
        },
        400,
      ),
    );

    await expect(
      apiRequest("/api/auth/register", {
        method: "POST",
        body: {},
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      details,
    });
  });

  it("handles non-JSON error responses", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("Service unavailable", {
        status: 503,
      }),
    );

    await expect(apiRequest("/api/events")).rejects.toMatchObject({
      status: 503,
      code: "HTTP_ERROR",
    });
  });

  it("handles network failures", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await expect(apiRequest("/api/events")).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
      code: "NETWORK_ERROR",
    });
  });

  it("supports successful responses without content", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(null, {
        status: 204,
      }),
    );

    const result = await apiRequest<void>("/api/events/event-1", {
      method: "DELETE",
      token: "admin-token",
    });

    expect(result).toBeUndefined();
  });

  it("rejects malformed successful JSON responses", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("Invalid JSON", {
        status: 200,
      }),
    );

    await expect(apiRequest("/api/events")).rejects.toMatchObject({
      status: 200,
      code: "INVALID_RESPONSE",
    });
  });

  it("supports request cancellation", async () => {
    const controller = new AbortController();

    fetchMock.mockResolvedValueOnce(jsonResponse([]));

    await apiRequest("/api/events", {
      signal: controller.signal,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/events",
      expect.objectContaining({
        signal: controller.signal,
      }),
    );
  });

  it("preserves aborted requests", async () => {
    const error = new DOMException("Request aborted", "AbortError");

    fetchMock.mockRejectedValueOnce(error);

    await expect(apiRequest("/api/events")).rejects.toBe(error);
  });

  it("exposes API errors as typed error instances", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          error: {
            code: "FORBIDDEN",
            message: "Administrator access required",
          },
        },
        403,
      ),
    );

    await expect(
      apiRequest("/api/events", {
        method: "POST",
        body: {},
      }),
    ).rejects.toBeInstanceOf(ApiError);
  });
});
