export interface ApiValidationDetail {
  path: Array<string | number>;
  message: string;
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
  signal?: AbortSignal;
}

interface ApiErrorPayload {
  code: string;
  message: string;
  details?: ApiValidationDetail[];
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ApiValidationDetail[];

  constructor(
    status: number,
    code: string,
    message: string,
    details?: ApiValidationDetail[],
  ) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidationDetail(value: unknown): value is ApiValidationDetail {
  return (
    isRecord(value) &&
    typeof value.message === "string" &&
    Array.isArray(value.path) &&
    value.path.every(
      (segment: unknown) =>
        typeof segment === "string" || typeof segment === "number",
    )
  );
}

function isAbortError(error: unknown): boolean {
  return isRecord(error) && error.name === "AbortError";
}

function parseApiError(payload: unknown): ApiErrorPayload | undefined {
  if (!isRecord(payload)) {
    return undefined;
  }

  const error = payload.error;

  if (
    !isRecord(error) ||
    typeof error.code !== "string" ||
    typeof error.message !== "string"
  ) {
    return undefined;
  }

  const details =
    Array.isArray(error.details) && error.details.every(isValidationDetail)
      ? error.details
      : undefined;

  return {
    code: error.code,
    message: error.message,
    details,
  };
}

export async function apiRequest<T = unknown>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { method = "GET", body, token, signal } = options;

  const headers = new Headers({
    Accept: "application/json",
  });

  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const requestBody = body === undefined ? undefined : JSON.stringify(body);

  let response: Response;

  try {
    response = await fetch(path, {
      method,
      headers,
      body: requestBody,
      signal,
    });
  } catch (error) {
    if (isAbortError(error) || signal?.aborted) {
      throw error;
    }

    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Unable to connect to the server. Please try again.",
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch (error) {
    if (isAbortError(error) || signal?.aborted) {
      throw error;
    }

    if (!response.ok) {
      throw new ApiError(
        response.status,
        "HTTP_ERROR",
        `Request failed with status ${response.status}.`,
      );
    }

    throw new ApiError(
      response.status,
      "INVALID_RESPONSE",
      "The server returned an invalid response.",
    );
  }

  if (!response.ok) {
    const apiError = parseApiError(payload);

    throw new ApiError(
      response.status,
      apiError?.code ?? "HTTP_ERROR",
      apiError?.message ?? `Request failed with status ${response.status}.`,
      apiError?.details,
    );
  }

  return payload as T;
}
