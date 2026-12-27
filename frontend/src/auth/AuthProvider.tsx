import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, type RegisterPayload, type User } from "../api/client";
import type { AvatarPreset, HomeView } from "../api/types";
import { ApiError } from "../api/errors";
import { AuthContext, type AuthContextValue, type AuthStatus } from "./AuthContext";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [attempt, setAttempt] = useState(0);

  // The server stopped accepting the session (refresh token expired or revoked).
  useEffect(() => {
    api.onSessionExpired(() => {
      setUser(null);
      setStatus("anonymous");
    });
    return () => api.onSessionExpired(null);
  }, []);

  // Restore the session on page load. In React StrictMode this effect runs
  // twice; the client merges both refreshes into one request.
  useEffect(() => {
    let cancelled = false;

    async function restore() {
      setStatus("loading");
      try {
        await api.restoreSession();
        const me = await api.getMe();
        if (cancelled) return;
        setUser(me);
        setStatus("authenticated");
      } catch (error) {
        if (cancelled) return;
        setUser(null);
        // 401 means "no valid session"; anything else is a connection or server problem.
        setStatus(error instanceof ApiError && error.status === 401 ? "anonymous" : "error");
      }
    }

    void restore();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const login = useCallback(async (email: string, password: string) => {
    await api.login(email, password);
    const me = await api.getMe();
    setUser(me);
    setStatus("authenticated");
  }, []);

  const register = useCallback(
    async (payload: RegisterPayload) => {
      await api.register(payload);
      await login(payload.email, payload.password);
    },
    [login],
  );

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
    setStatus("anonymous");
  }, []);

  const completeOnboarding = useCallback(
    async (homeView: HomeView, avatar: AvatarPreset) => {
      const updated = await api.completeOnboarding(homeView, avatar);
      setUser(updated);
    },
    [],
  );

  const updateProfile = useCallback(async (changes: Parameters<typeof api.updateProfile>[0]) => {
    setUser(await api.updateProfile(changes));
  }, []);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, login, register, completeOnboarding, updateProfile, logout, retry }),
    [status, user, login, register, completeOnboarding, updateProfile, logout, retry],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
