import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";

import { AuthContext } from "./auth.context";
import type { AuthSession } from "../types/auth.types";

const STORAGE_KEY = "ticketly.session";
const MAX_TIMEOUT = 2147483647;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSession(value: unknown): value is AuthSession {
  if (!isRecord(value)) return false;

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

function tokenExpiresAt(token: string): number | null {
  try {
    const parts = token.split(".");

    if (
      parts.length !== 3 ||
      parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part))
    ) {
      return null;
    }

    const encoded = parts[1]!;

    const decoded = atob(
      encoded.replace(/-/g, "+").replace(/_/g, "/"),
    );

    const payload: unknown = JSON.parse(decoded);

    if (!isRecord(payload)) return null;

    const expiration = payload.exp;

    if (
      typeof expiration !== "number" ||
      !Number.isSafeInteger(expiration) ||
      expiration <= 0 ||
      !Number.isSafeInteger(expiration * 1000)
    ) {
      return null;
    }

    return expiration * 1000;
  } catch {
    return null;
  }
}

function isActiveSession(value: unknown): value is AuthSession {
  if (!isSession(value)) return false;

  const expiresAt = tokenExpiresAt(value.token);

  return expiresAt !== null && expiresAt > Date.now();
}

function clearStoredSession() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Browser storage may be unavailable.
  }
}

function restoreSession(): AuthSession | null {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);

    if (!stored) return null;

    const parsed: unknown = JSON.parse(stored);

    if (isActiveSession(parsed)) {
      return parsed;
    }
  } catch {
    // Invalid or unavailable storage.
  }

  clearStoredSession();

  return null;
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] =
    useState<AuthSession | null>(restoreSession);

  const authenticate = useCallback((nextSession: AuthSession) => {
    if (!isActiveSession(nextSession)) {
      throw new Error("The server returned an invalid or expired session.");
    }

    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(nextSession),
      );
    } catch {
      // Authentication can continue in memory.
    }

    setSession(nextSession);
  }, []);

  const signOut = useCallback(() => {
    clearStoredSession();
    setSession(null);
  }, []);

  useEffect(() => {
    if (!session) return;

    const expiresAt = tokenExpiresAt(session.token);

    if (expiresAt === null) {
      return;
    }

    let timer: number;

    function checkExpiration() {
      if (Date.now() >= expiresAt!) {
        signOut();
      } else {
        schedule();
      }
    }

    function schedule() {
      window.clearTimeout(timer);

      timer = window.setTimeout(
        checkExpiration,
        Math.max(
          0,
          Math.min(expiresAt! - Date.now(), MAX_TIMEOUT),
        ),
      );
    }

    function handleFocus() {
      if (Date.now() >= expiresAt!) {
        signOut();
      }
    }

    schedule();

    window.addEventListener("focus", handleFocus);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", handleFocus);
    };
  }, [session, signOut]);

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
