import { ApiError } from "./errors";
import type { AvatarPreset, HomeView } from "./types";

export interface User {
  id: number;
  email: string;
  full_name: string;
  instagram_username: string;
  home_view: HomeView;
  avatar: AvatarPreset;
  onboarding_completed: boolean;
}

export interface RegisterPayload {
  email: string;
  password: string;
  full_name: string;
  instagram_username?: string;
}

export interface ApiClientOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  /** Pause before the one retry of a refresh that was rejected with 401. */
  refreshRetryDelayMs?: number;
}

interface SendOptions {
  method?: string;
  body?: unknown;
  token?: string | null;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  /** Set to false for endpoints that do not take an access token. */
  auth?: boolean;
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  try {
    return await response.json();
  } catch {
    return null;
  }
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * HTTP client that owns the access token.
 *
 * - The access token lives only in memory; the refresh token is an HttpOnly cookie.
 * - Concurrent refreshes are merged into one request (single flight), because
 *   the backend rotates the refresh token and a second use of the old one fails.
 * - `generation` changes on login/logout so that a refresh that was already in
 *   flight cannot revive a session that has ended.
 */
export function createApiClient(options: ApiClientOptions = {}) {
  const baseUrl = options.baseUrl ?? "/api/v1";
  const doFetch: typeof fetch = options.fetchImpl ?? ((...args) => fetch(...args));
  const refreshRetryDelayMs = options.refreshRetryDelayMs ?? 300;

  let accessToken: string | null = null;
  let generation = 0;
  let refreshInFlight: Promise<string> | null = null;
  let sessionExpiredHandler: (() => void) | null = null;

  async function send<T>(path: string, { method = "GET", body, token }: SendOptions = {}): Promise<T> {
    // Content-Type is always JSON: the backend rejects cookie endpoints without it (CSRF defence).
    const headers: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/json",
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    let response: Response;
    try {
      response = await doFetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        credentials: "same-origin",
      });
    } catch {
      throw new ApiError(0, null, "Network error");
    }

    const data = await readBody(response);
    if (!response.ok) throw new ApiError(response.status, data);
    return data as T;
  }

  function startSession(token: string): void {
    generation += 1;
    accessToken = token;
  }

  function endSession(): void {
    generation += 1;
    accessToken = null;
    refreshInFlight = null;
  }

  function expireSession(): void {
    endSession();
    sessionExpiredHandler?.();
  }

  function refreshAccessToken(): Promise<string> {
    if (refreshInFlight) return refreshInFlight;

    const startedIn = generation;
    const attempt = async (): Promise<{ access: string }> => {
      try {
        return await send<{ access: string }>("/auth/refresh/", { method: "POST" });
      } catch (error) {
        // Another tab may have rotated the cookie a moment ago: try once more.
        if (error instanceof ApiError && error.status === 401) {
          await sleep(refreshRetryDelayMs);
          return send<{ access: string }>("/auth/refresh/", { method: "POST" });
        }
        throw error;
      }
    };

    const promise: Promise<string> = attempt()
      .then(({ access }) => {
        if (startedIn !== generation) {
          throw new ApiError(401, null, "Session changed during refresh");
        }
        accessToken = access;
        return access;
      })
      .finally(() => {
        if (refreshInFlight === promise) refreshInFlight = null;
      });
    refreshInFlight = promise;
    return promise;
  }

  async function request<T>(path: string, { auth = true, ...rest }: RequestOptions = {}): Promise<T> {
    if (!auth) return send<T>(path, rest);

    const tokenUsed = accessToken;
    try {
      return await send<T>(path, { ...rest, token: tokenUsed });
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;

      let freshToken: string;
      if (accessToken && accessToken !== tokenUsed) {
        // A parallel request already refreshed the token.
        freshToken = accessToken;
      } else {
        try {
          freshToken = await refreshAccessToken();
        } catch (refreshError) {
          if (refreshError instanceof ApiError && refreshError.status === 401) {
            expireSession();
            throw error;
          }
          // Network error, 429 or 5xx: the session may still be valid, keep it.
          throw refreshError;
        }
      }

      try {
        return await send<T>(path, { ...rest, token: freshToken });
      } catch (retryError) {
        if (retryError instanceof ApiError && retryError.status === 401) expireSession();
        throw retryError;
      }
    }
  }

  return {
    /** Called when the server no longer accepts the session. */
    onSessionExpired(handler: (() => void) | null): void {
      sessionExpiredHandler = handler;
    },

    async login(email: string, password: string): Promise<void> {
      const { access } = await send<{ access: string }>("/auth/login/", {
        method: "POST",
        body: { email, password },
      });
      startSession(access);
    },

    register(payload: RegisterPayload): Promise<unknown> {
      return request("/auth/register/", { method: "POST", body: payload, auth: false });
    },

    /** Local state is cleared first, so the user is logged out even if the request fails. */
    async logout(): Promise<void> {
      endSession();
      try {
        await send("/auth/logout/", { method: "POST" });
      } catch {
        // Nothing useful to do: the cookie expires on its own.
      }
    },

    /** Uses the refresh cookie to start a session, e.g. after a page reload. */
    async restoreSession(): Promise<void> {
      await refreshAccessToken();
    },

    getMe(): Promise<User> {
      return request<User>("/auth/me/");
    },

    updateProfile(
      changes: Partial<Pick<User, "full_name" | "instagram_username" | "home_view" | "avatar">>,
    ): Promise<User> {
      return request<User>("/auth/me/", { method: "PATCH", body: changes });
    },

    completeOnboarding(homeView: HomeView, avatar: AvatarPreset): Promise<User> {
      return request<User>("/auth/onboarding/", {
        method: "PATCH",
        body: { home_view: homeView, avatar },
      });
    },

    request,
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

export const api: ApiClient = createApiClient();
