import { useState } from "react";
import type { ReactNode } from "react";

import { AuthContext } from "./auth.context";

import type { AuthSession } from "../types/auth.types";

const STORAGE_KEY = "ticketly.session";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSession(value: unknown): value is AuthSession {
  if (!isRecord(value)) {
    return false;
  }

  const user = value.user;

  return (
    typeof value.token === "string" &&
    value.token.length > 0 &&
    isRecord(user) &&
    typeof user.id === "string" &&
    typeof user.name === "string" &&
    typeof user.email === "string" &&
    (user.role === "CUSTOMER" || user.role === "ADMIN")
  );
}

function restoreSession(): AuthSession | null {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return null;
    }

    const parsed: unknown = JSON.parse(stored);

    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState<AuthSession | null>(restoreSession);

  function authenticate(nextSession: AuthSession) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    } catch {
      // Authentication can still work in memory
      // when browser storage is unavailable.
    }

    setSession(nextSession);
  }

  function signOut() {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Always clear the in-memory session.
    }

    setSession(null);
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        authenticate,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
