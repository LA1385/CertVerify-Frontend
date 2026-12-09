"use client";

import { create } from "zustand";
import type { RefreshResponse } from "@/types/auth";
import { AuthApiError, AuthNetworkError, refreshSession } from "./services";

type RegistrationHandoff = {
  email: string;
  message: string;
};

type AuthSession = {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
};

type AuthState = {
  registrationHandoff: RegistrationHandoff | null;
  session: AuthSession | null;
  startSession: (tokens: RefreshResponse) => void;
};

const refreshLeadTimeMs = 30_000;
const refreshRetryDelayMs = 5_000;

export const useAuthStore = create<AuthState>((set, get) => {
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  let expirationTimer: ReturnType<typeof setTimeout> | undefined;

  // Clears credentials only if they still belong to this session.
  function clearSession(session: AuthSession) {
    if (get().session !== session) return;

    clearTimeout(refreshTimer);
    clearTimeout(expirationTimer);
    set({ session: null });
  }

  // Renews the current session and retries a temporary failure once.
  async function renewSession(session: AuthSession, canRetry: boolean) {
    if (get().session !== session) return;

    if (Date.now() >= session.expiresAt) {
      clearSession(session);
      return;
    }

    try {
      const tokens = await refreshSession(session.refreshToken);
      if (get().session === session) {
        get().startSession(tokens);
      }
    } catch (error) {
      if (get().session !== session) return;

      if (error instanceof AuthApiError && error.status === 401) {
        clearSession(session);
        return;
      }

      const isTemporary =
        error instanceof AuthNetworkError ||
        (error instanceof AuthApiError && error.status === 503);
      if (canRetry && isTemporary && Date.now() + refreshRetryDelayMs < session.expiresAt) {
        refreshTimer = setTimeout(() => void renewSession(session, false), refreshRetryDelayMs);
      }
    }
  }

  return {
    registrationHandoff: null,
    session: null,

    // Saves both tokens and schedules renewal before the access token expires.
    startSession({ access_token, refresh_token, expires_in }) {
      clearTimeout(refreshTimer);
      clearTimeout(expirationTimer);

      const lifetime = expires_in * 1000;
      const session = {
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresAt: Date.now() + lifetime,
      };
      const refreshDelay = lifetime - Math.min(refreshLeadTimeMs, lifetime / 2);

      refreshTimer = setTimeout(() => void renewSession(session, true), refreshDelay);
      expirationTimer = setTimeout(() => clearSession(session), lifetime);
      set({ session });
    },
  };
});
