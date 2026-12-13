import { createContext, useContext } from "react";

import type { AuthSession } from "../types/auth.types";

export interface AuthContextValue {
  session: AuthSession | null;
  authenticate: (session: AuthSession) => void;
  signOut: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }

  return context;
}
