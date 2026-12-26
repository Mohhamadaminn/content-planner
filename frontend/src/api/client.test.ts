import { describe, expect, it, vi } from "vitest";
import { createApiClient } from "./client";
import { ApiError } from "./errors";

type Handler = (request: {
  path: string;
  headers: Record<string, string>;
  method: string;
  body?: unknown;
}) => Response | Promise<Response>;

function json(status: number, body: unknown = {}): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** Fake fetch: handlers are looked up by "METHOD /path"; every call is recorded. */
function setup(handlers: Record<string, Handler | Handler[]>) {
  const calls: { key: string; headers: Record<string, string>; body?: unknown }[] = [];
  const queues = new Map<string, Handler[]>();
  for (const [key, value] of Object.entries(handlers)) {
    queues.set(key, Array.isArray(value) ? [...value] : [value]);
  }

  const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input).replace("/api/v1", "");
    const method = init?.method ?? "GET";
    const headers = (init?.headers ?? {}) as Record<string, string>;
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
    const key = `${method} ${path}`;
    calls.push({ key, headers, body });
    const queue = queues.get(key);
    if (!queue || queue.length === 0) throw new Error(`Unexpected request: ${key}`);
    const handler = queue.length > 1 ? queue.shift()! : queue[0];
    return handler({ path, headers, method, body });
  }) as unknown as typeof fetch;

  const client = createApiClient({ fetchImpl, refreshRetryDelayMs: 0 });
  const count = (key: string) => calls.filter((c) => c.key === key).length;
  return { client, calls, count };
}

const ok = (body: unknown) => () => json(200, body);
const status = (code: number, body: unknown = { detail: "x" }) => () => json(code, body);

describe("api client", () => {
  it("always sends a JSON content type, even without a body", async () => {
    const { client, calls } = setup({ "POST /auth/logout/": status(204) });
    await client.logout();
    expect(calls[0].headers["Content-Type"]).toBe("application/json");
  });

  it("sends the access token after login", async () => {
    const { client, calls } = setup({
      "POST /auth/login/": ok({ access: "A1" }),
      "GET /auth/me/": ok({ id: 1 }),
    });
    await client.login("a@b.co", "pw");
    await client.getMe();
    expect(calls[1].headers.Authorization).toBe("Bearer A1");
  });

  it("saves only the selected onboarding preferences with the authenticated request", async () => {
    const user = {
      id: 1,
      email: "a@b.co",
      full_name: "A",
      instagram_username: "",
      home_view: "calendar",
      avatar: "flower",
      onboarding_completed: true,
    };
    const { client, calls } = setup({
      "POST /auth/login/": ok({ access: "A1" }),
      "PATCH /auth/onboarding/": ok(user),
    });
    await client.login("a@b.co", "pw");

    await expect(client.completeOnboarding("calendar", "flower")).resolves.toEqual(user);

    expect(calls[1].headers.Authorization).toBe("Bearer A1");
    expect(calls[1].body).toEqual({ home_view: "calendar", avatar: "flower" });
  });

  it("refreshes once on 401 and retries the request", async () => {
    const { client, calls, count } = setup({
      "POST /auth/login/": ok({ access: "OLD" }),
      "GET /auth/me/": [(r) => (r.headers.Authorization === "Bearer OLD" ? json(401) : json(200, { id: 1 }))],
      "POST /auth/refresh/": ok({ access: "NEW" }),
    });
    await client.login("a@b.co", "pw");
    await expect(client.getMe()).resolves.toEqual({ id: 1 });
    expect(count("POST /auth/refresh/")).toBe(1);
    expect(calls.at(-1)?.headers.Authorization).toBe("Bearer NEW");
  });

  it("merges parallel 401s into a single refresh request", async () => {
    const { client, count } = setup({
      "POST /auth/login/": ok({ access: "OLD" }),
      "GET /auth/me/": (r) => (r.headers.Authorization === "Bearer OLD" ? json(401) : json(200, { id: 1 })),
      "POST /auth/refresh/": async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
        return json(200, { access: "NEW" });
      },
    });
    await client.login("a@b.co", "pw");
    await Promise.all([client.getMe(), client.getMe(), client.getMe()]);
    expect(count("POST /auth/refresh/")).toBe(1);
  });

  it("merges two restoreSession calls (React StrictMode) into one request", async () => {
    const { client, count } = setup({ "POST /auth/refresh/": ok({ access: "A" }) });
    await Promise.all([client.restoreSession(), client.restoreSession()]);
    expect(count("POST /auth/refresh/")).toBe(1);
  });

  it("retries a rejected refresh once (another tab may have rotated the cookie)", async () => {
    const { client, count } = setup({
      "POST /auth/refresh/": [status(401), ok({ access: "A" })],
    });
    await expect(client.restoreSession()).resolves.toBeUndefined();
    expect(count("POST /auth/refresh/")).toBe(2);
  });

  it("expires the session when refresh is rejected twice", async () => {
    const { client } = setup({
      "POST /auth/login/": ok({ access: "OLD" }),
      "GET /auth/me/": status(401),
      "POST /auth/refresh/": status(401),
    });
    const expired = vi.fn();
    client.onSessionExpired(expired);
    await client.login("a@b.co", "pw");
    await expect(client.getMe()).rejects.toMatchObject({ status: 401 });
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it("expires the session when the retried request is still 401", async () => {
    const { client } = setup({
      "POST /auth/login/": ok({ access: "OLD" }),
      "GET /auth/me/": status(401),
      "POST /auth/refresh/": ok({ access: "NEW" }),
    });
    const expired = vi.fn();
    client.onSessionExpired(expired);
    await client.login("a@b.co", "pw");
    await expect(client.getMe()).rejects.toBeInstanceOf(ApiError);
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it("keeps the session when refresh fails for a non-401 reason", async () => {
    const { client } = setup({
      "POST /auth/login/": ok({ access: "OLD" }),
      "GET /auth/me/": status(401),
      "POST /auth/refresh/": status(429),
    });
    const expired = vi.fn();
    client.onSessionExpired(expired);
    await client.login("a@b.co", "pw");
    await expect(client.getMe()).rejects.toMatchObject({ status: 429 });
    expect(expired).not.toHaveBeenCalled();
  });

  it("reports network failures as status 0", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;
    const client = createApiClient({ fetchImpl });
    await expect(client.login("a@b.co", "pw")).rejects.toMatchObject({ status: 0 });
  });

  it("does not let a refresh that was in flight revive a logged-out session", async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const { client, calls } = setup({
      "POST /auth/refresh/": async () => {
        await gate;
        return json(200, { access: "LATE" });
      },
      "POST /auth/logout/": status(204),
      "GET /auth/me/": status(401),
    });
    const restoring = client.restoreSession();
    await client.logout();
    release();
    await expect(restoring).rejects.toMatchObject({ status: 401 });

    // The late token must not be used: the next request has no Authorization header.
    await expect(client.getMe().catch(() => undefined)).resolves.toBeUndefined();
    const meCall = calls.find((c) => c.key === "GET /auth/me/");
    expect(meCall?.headers.Authorization).toBeUndefined();
  });

  it("clears local state on logout even if the request fails", async () => {
    const { client, calls } = setup({
      "POST /auth/login/": ok({ access: "A" }),
      "POST /auth/logout/": status(500),
      "GET /auth/me/": status(401),
    });
    await client.login("a@b.co", "pw");
    await expect(client.logout()).resolves.toBeUndefined();
    await client.getMe().catch(() => undefined);
    expect(calls.find((c) => c.key === "GET /auth/me/")?.headers.Authorization).toBeUndefined();
  });
});
