/**
 * `fetchLegalDocument` - the one same-origin read of a legal document (the Terms gate and the
 * sign-up Terms popup).
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fetchLegalDocument } from "@/lib/legal/client";

const fetchMock = vi.fn<typeof fetch>();

const body = {
  kind: "terms",
  version: "2026-11-28",
  html: "<p>Terms</p>",
  sha256: "e".repeat(64),
};

const answer = (json: unknown, status = 200) =>
  new Response(JSON.stringify(json), { status, headers: { "Content-Type": "application/json" } });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchLegalDocument", () => {
  it("reads the named version from this app's own route", async () => {
    fetchMock.mockResolvedValueOnce(answer(body));
    await expect(fetchLegalDocument("terms", "2026-11-28")).resolves.toEqual(body);
    expect(String(fetchMock.mock.calls[0][0])).toBe("/api/legal/terms/2026-11-28");
  });

  it("asks the server every time, never a copy the browser kept (2026-12-16)", async () => {
    // The route marks a named version immutable for a year, and terms/2026-11-28 was re-pinned in
    // place on 2026-12-08: a browser holding the old copy failed the fingerprint check for good.
    fetchMock.mockResolvedValueOnce(answer(body));
    await fetchLegalDocument("terms", "2026-11-28");
    expect(fetchMock.mock.calls[0][1]?.cache).toBe("no-cache");
  });

  it("rejects a version this app does not hold", async () => {
    fetchMock.mockResolvedValueOnce(answer({ error: "No such document." }, 404));
    await expect(fetchLegalDocument("terms", "1999-01-01")).rejects.toThrow("unavailable (404)");
  });

  it("rejects an answer it cannot read", async () => {
    fetchMock.mockResolvedValueOnce(answer({ kind: "terms" }));
    await expect(fetchLegalDocument("terms")).rejects.toThrow("Unreadable legal document");
  });
});
