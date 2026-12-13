import { apiRequest } from "./client";

import type {
  AuthSession,
  LoginCredentials,
  RegisterCredentials,
} from "../types/auth.types";

export function login(
  credentials: LoginCredentials,
  signal?: AbortSignal,
): Promise<AuthSession> {
  return apiRequest<AuthSession>("/api/auth/login", {
    method: "POST",

    body: {
      email: credentials.email,
      password: credentials.password,
    },

    signal,
  });
}

export function register(
  credentials: RegisterCredentials,
  signal?: AbortSignal,
): Promise<AuthSession> {
  return apiRequest<AuthSession>("/api/auth/register", {
    method: "POST",

    body: {
      name: credentials.name,
      email: credentials.email,
      password: credentials.password,
    },

    signal,
  });
}
