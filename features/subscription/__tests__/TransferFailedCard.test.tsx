// 07-D for a recipient whose own account has a failed collection (the user, 2026-12-14): their
// card still shows under Payment method, with no "Add a card" note and no Add card link - a new
// card does not settle a failed payment. The API's blocker says why Confirm waits.

import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setAuth } from "@/lib/auth";

import { SUMMARY_FIXTURES, TODAY } from "@/features/subscription/__fixtures__/modulePage";
import {
  INCOMING_REQUEST,
  RECIPIENT_DUNNING,
} from "@/features/subscription/__fixtures__/transfers";
import { NEEDS_ACCOUNT, NO_BILLING_ACCOUNT_YET } from "@/features/subscription/lib/transfer";
import { SubscriptionRequestsScreen } from "@/features/subscription/routes/SubscriptionRequestsScreen";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
}));

const BLOCKER =
  "You have a payment still being collected. Settle it first, then you can accept this transfer.";

const fetchMock = vi.fn<typeof fetch>();

function reply(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  setAuth("h.eyJ1c2VyX2lkIjoidTEifQ.s", "", "");
  fetchMock.mockImplementation(async (input) => {
    const path = new URL(String(input)).pathname;
    if (path === "/api/me/subscriptions/transfers")
      return reply({ transfers: [{ ...INCOMING_REQUEST, blockers: [BLOCKER] }] });
    if (path === "/api/me/billing/accounts") return reply(RECIPIENT_DUNNING);
    return reply(SUMMARY_FIXTURES.M24);
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("07-D with the recipient's payment failed", () => {
  it("shows their card, asks for no new one, and Confirm waits on the blocker", async () => {
    render(<SubscriptionRequestsScreen today={TODAY} />);
    const review = await screen.findByRole("region", { name: "Transfer request" });
    const panel = within(review).getByRole("region", { name: "Subscription Summary" });

    expect(await within(panel).findByText("Visa 4121")).toBeInTheDocument();
    expect(within(panel).queryByText(NO_BILLING_ACCOUNT_YET)).toBeNull();
    expect(within(panel).queryByText(NEEDS_ACCOUNT)).toBeNull();
    expect(within(panel).queryByRole("button", { name: "Add card" })).toBeNull();
    expect(within(panel).getByText(BLOCKER)).toBeInTheDocument();
    expect(
      within(panel).getByRole("button", { name: "Confirm Subscription Transfer" }),
    ).toBeDisabled();
  });
});
