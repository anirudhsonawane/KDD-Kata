import { useEffect, useRef, useState } from "react";

import { ApiError } from "../api/client";

import type { AuthSession } from "../types/auth.types";

type AuthRequest = (signal: AbortSignal) => Promise<AuthSession>;

export function useAuthSubmit() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      activeRequest.current?.abort();
    };
  }, []);

  function clearError() {
    setError(null);
  }

  async function submit(
    request: AuthRequest,
    onAuthenticated: (session: AuthSession) => void,
  ) {
    if (activeRequest.current) {
      return;
    }

    const controller = new AbortController();

    activeRequest.current = controller;

    setError(null);
    setLoading(true);

    try {
      const session = await request(controller.signal);

      if (!controller.signal.aborted) {
        onAuthenticated(session);
      }
    } catch (cause) {
      if (controller.signal.aborted) {
        return;
      }

      setError(
        cause instanceof ApiError
          ? cause.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
      }

      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }

  return {
    loading,
    error,
    clearError,
    submit,
  };
}
