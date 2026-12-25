// The hub renews its 30-minute token before it runs out (lib/renew.ts over @minty/shared/renew,
// 2026-12-25; it reloaded through the hand-off on a lapsed token): a call in the token's last six
// minutes renews it first and goes out with the fresh one, keeping the company; a refusal changes
// nothing and the call goes out as before.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { mintyFetch, pettyCashFetch } from "@/lib/apiClient";
import { clearAuth, getAuth, setAuth } from "@/lib/auth";
import { env } from "@/lib/env";
import { _resetHandoffForTests } from "@/lib/handoff";
import { _resetRenewForTests } from "@/lib/renew";

const b64 = (o: unknown) =>
  btoa(JSON.stringify(o)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
const token = (secondsLeft: number, tag = "old") =>
  `${b64({ alg: "HS256" })}.${b64({ exp: Math.floor(Date.now() / 1000) + secondsLeft, tag })}.sig`;
const answer = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const fetchMock = vi.fn<typeof fetch>();
const RENEW = `${env.ACCOUNTS_API_URL}/api/handoff/renew`;

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  _resetHandoffForTests(vi.fn());
  _resetRenewForTests();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  _resetHandoffForTests();
  clearAuth();
});

describe("a call in the token's last minutes", () => {
  it("renews it first and goes out with the fresh token, the company kept", async () => {
    const old = token(120);
    const fresh = token(1800, "fresh");
    setAuth(old, "e1", "Olive Shop");
    fetchMock.mockImplementation(async (input) =>
      String(input) === RENEW ? answer(200, { token: fresh }) : answer(200, { ok: true }),
    );

    await pettyCashFetch("/api/petty-cash/v1/companies/e1/sales-methods");

    expect(String(fetchMock.mock.calls[0][0])).toBe(RENEW);
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get("Authorization")).toBe(
      `Bearer ${old}`,
    );
    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get("Authorization")).toBe(
      `Bearer ${fresh}`,
    );
    expect(getAuth()).toEqual({ token: fresh, entityId: "e1", entityName: "Olive Shop" });
  });

  it("the entity list's token (no company) is renewed the same way", async () => {
    setAuth(token(120), "", "");
    const fresh = token(1800, "fresh");
    fetchMock.mockImplementation(async (input) =>
      String(input) === RENEW ? answer(200, { token: fresh }) : answer(200, { entities: [] }),
    );

    await mintyFetch("/api/me/entities");

    expect(getAuth()?.token).toBe(fresh);
  });

  it("a refused renewal changes nothing: the call goes out with the old token", async () => {
    const old = token(120);
    setAuth(old, "e1", "Olive Shop");
    fetchMock.mockImplementation(async (input) =>
      String(input) === RENEW
        ? answer(401, { reason: "session_expired" })
        : answer(200, { ok: true }),
    );

    await pettyCashFetch("/api/petty-cash/v1/companies/e1/sales-methods");

    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get("Authorization")).toBe(
      `Bearer ${old}`,
    );
    expect(getAuth()?.token).toBe(old);
  });

  it("a token with more than six minutes left is not renewed", async () => {
    setAuth(token(900), "e1", "Olive Shop");
    fetchMock.mockResolvedValue(answer(200, { ok: true }));

    await pettyCashFetch("/api/petty-cash/v1/companies/e1/sales-methods");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).not.toBe(RENEW);
  });
});
