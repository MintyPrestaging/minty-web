// The transfer screens' rules (Figma section 07): minor-unit money, the paid-through day and
// the responsibility sentence, the person a request waits on, inherited trials, the expiry chip.
// The recipient's charge line (the owner, 2026-12-15): how much, for which days, and when.

import { describe, expect, it } from "vitest";

import {
  INCOMING_REQUEST,
  SUBSCRIBER_OPTIONS,
  SUBSCRIBER_OPTIONS_ALONE,
  SUBSCRIBER_OPTIONS_PENDING,
} from "@/features/subscription/__fixtures__/transfers";
import { longDate, shortDate, utcDay } from "@/features/subscription/lib/subscriptionSummary";
import {
  chargeLine,
  declinedNote,
  expiresLabel,
  undatedDecline,
  formatMinor,
  paidThrough,
  pendingRecipient,
  pendingSentence,
  responsibilityNote,
} from "@/features/subscription/lib/transfer";

describe("formatMinor", () => {
  // owner 2026-10-21: one money rule (@minty/shared/money) - a price by its code, never a
  // symbol, so formatMinor no longer takes one (it printed "HK$88" when handed "HK$").
  it("turns the engine's minor units into the page's money", () => {
    expect(formatMinor(8800, "HKD")).toBe("HKD\u00a088");
    expect(formatMinor(8850, "HKD")).toBe("HKD\u00a088.50");
    expect(formatMinor(28000, null)).toBe("280");
  });
});

describe("the payer's side", () => {
  it("reads the paid-through day off the company, and writes the sentence", () => {
    const day = paidThrough(SUBSCRIBER_OPTIONS)!;
    expect(day).toEqual(utcDay(SUBSCRIBER_OPTIONS.paid_through));
    expect(responsibilityNote("Company B Limited", day)).toBe(
      `Send request to take over the subscription. You are still responsible for Company B Limited until the transfer is successfully completed. This subscription has been paid up until ${longDate(day)}. The new subscriber will begin incurring charges after this date.`,
    );
    expect(responsibilityNote("Company B Limited", null)).toBe(
      "Send request to take over the subscription. You are still responsible for Company B Limited until the transfer is successfully completed.",
    );
  });

  it("still says it when there is nobody to hand the company to", () => {
    // The payer is the only admin, so the API prices no quotes - the date used to come off
    // one of those, and the footer lost two sentences on exactly this company.
    expect(SUBSCRIBER_OPTIONS_ALONE.candidates.every((c) => !c.quote)).toBe(true);
    expect(paidThrough(SUBSCRIBER_OPTIONS_ALONE)).toEqual(utcDay(SUBSCRIBER_OPTIONS.paid_through));
    // And with a request already waiting, where quotes are not priced either.
    expect(paidThrough(SUBSCRIBER_OPTIONS_PENDING)).not.toBeNull();
  });

  it("falls back to a candidate's quote when the company does not say", () => {
    // An API that has not shipped the field yet still answers through the old path.
    const older = { ...SUBSCRIBER_OPTIONS, paid_through: null };
    expect(paidThrough(older)).toEqual(utcDay(SUBSCRIBER_OPTIONS.candidates[1].quote!.covers_from));
  });

  it("names the person an offer waits on, and since when", () => {
    expect(pendingRecipient(SUBSCRIBER_OPTIONS)).toBeNull();
    const who = pendingRecipient(SUBSCRIBER_OPTIONS_PENDING)!;
    expect(who.name).toBe("Jiwon Kim");
    expect(who.email).toBe("jiwon.kim@oliveandvine.com");
    expect(who.since).toEqual(utcDay(SUBSCRIBER_OPTIONS_PENDING.pending_transfer!.since));
    expect(pendingSentence(who)).toBe(
      `Transfer request sent to Jiwon Kim (jiwon.kim@oliveandvine.com) on ${shortDate(who.since!)}.`,
    );
    // An offer to someone no longer listed is named from the offer itself (the panel was blank).
    const gone = pendingRecipient({
      ...SUBSCRIBER_OPTIONS_PENDING,
      candidates: SUBSCRIBER_OPTIONS_PENDING.candidates.filter((c) => c.id !== "u-jiwon"),
    })!;
    expect(gone.name).toBe("Jiwon Kim");
    expect(gone.email).toBe("jiwon.kim@oliveandvine.com");
    // Someone invited with the request: their address alone, once.
    const invited = pendingRecipient({
      ...SUBSCRIBER_OPTIONS_PENDING,
      pending_transfer: {
        ...SUBSCRIBER_OPTIONS_PENDING.pending_transfer!,
        to_user_id: null,
        to_name: "fresh@co.com",
        to_email: "fresh@co.com",
      },
    })!;
    expect(invited.name).toBe("");
    expect(pendingSentence(invited)).toBe(
      `Transfer request sent to fresh@co.com on ${shortDate(invited.since!)}.`,
    );
    // An older API with no address on the offer still names the invitee from to_name.
    const older = pendingRecipient({
      ...SUBSCRIBER_OPTIONS_PENDING,
      pending_transfer: {
        id: "t-9",
        to_user_id: null,
        to_name: "fresh@co.com",
        status: "pending",
        since: SUBSCRIBER_OPTIONS_PENDING.pending_transfer!.since,
      },
    })!;
    expect(older.email).toBe("fresh@co.com");
    // No date: the sentence leaves the "on" out rather than inventing one.
    expect(pendingSentence({ name: "", email: "", since: null })).toBe(
      "Transfer request sent to them.",
    );
  });
});

describe("the recipient's side", () => {
  it("says what happens to a declined module - and a trial ends on a different day", () => {
    const day = utcDay(INCOMING_REQUEST.quote!.covers_from)!;
    const paid = (name: string) => ({ name, trialing: false });
    const trial = (name: string) => ({ name, trialing: true });

    expect(declinedNote([], day)).toBe("No pending changes");
    expect(declinedNote([paid("Payment Request")], day)).toBe(
      `Payment Request ends on ${shortDate(day)}.`,
    );
    expect(declinedNote([paid("Petty Cash"), paid("Payment Request")], day)).toBe(
      `Petty Cash and Payment Request end on ${shortDate(day)}.`,
    );
    // A trial runs its free days out and then does not convert - it does not stop when the
    // outgoing payer's money does, which is what this used to claim.
    expect(declinedNote([trial("Petty Cash")], day)).toBe(
      "Petty Cash ends when the trial runs out.",
    );
    // One of each: two sentences, because they are two different days.
    expect(declinedNote([trial("Petty Cash"), paid("Payment Request")], day)).toBe(
      `Petty Cash ends when the trial runs out. Payment Request ends on ${shortDate(day)}.`,
    );
  });

  it("refuses, loudly, when a PAID module is declined and nothing says when it ends", () => {
    const paid = (name: string) => ({ name, trialing: false });
    const trial = (name: string) => ({ name, trialing: true });
    const day = utcDay(INCOMING_REQUEST.quote!.covers_from)!;

    // The date comes from the same read that prices the handover, so its absence means the
    // pricing failed - not that the answer is "no date". Worded softly it reads as ordinary
    // copy above a button that cancels a module for real.
    expect(undatedDecline([paid("Payment Request")], null)).toMatch(
      /can't tell when Payment Request would stop being billed/,
    );
    expect(() => declinedNote([paid("Payment Request")], null)).toThrow(/no end date/);

    // Nothing wrong in any of these.
    expect(undatedDecline([paid("Payment Request")], day)).toBeNull();
    expect(undatedDecline([], null)).toBeNull();
    // A declined trial ends at its own trial end and never needed this date.
    expect(undatedDecline([trial("Petty Cash")], null)).toBeNull();
    expect(declinedNote([trial("Petty Cash")], null)).toBe(
      "Petty Cash ends when the trial runs out.",
    );
  });

  it("dates the expiry chip", () => {
    expect(expiresLabel(INCOMING_REQUEST)).toBe(
      `Expires ${shortDate(utcDay(INCOMING_REQUEST.expires_at)!)}`,
    );
  });

  it("dates the expiry chip on the entity's calendar", () => {
    expect(
      expiresLabel({ ...INCOMING_REQUEST, expires_at: "2026-12-20T18:00:00Z" }, "Asia/Hong_Kong"),
    ).toBe("Expires 21 Dec 2026");
  });
});

describe("the recipient's charge (the owner, 2026-12-15)", () => {
  const base = {
    currency: "HKD",
    period_start: "2026-12-23T00:00:00Z",
    period_end: "2027-01-23T00:00:00Z",
    anchor_at: "2026-11-23T00:00:00Z",
    anchor_is_new: false,
  };

  it("on the renewal: nothing today, the line on the next renewal (the 14 Dec test)", () => {
    expect(
      chargeLine(
        {
          ...base,
          amount: 18065,
          covers_from: "2027-01-09T00:00:00Z",
          covers_to: "2027-01-23T00:00:00Z",
          charge_when: "renewal",
          charge_on: "2026-12-23T00:00:00Z",
        },
        "M44",
      ),
    ).toBe(
      "No charge today. On 23 Dec 2026, your renewal adds M44 for 9 Jan 2027 – 23 Jan 2027: HKD\u00a0180.65. From 23 Jan 2027, it is billed with your other entities.",
    );
  });

  it("now: charged on Confirm, to the next billing date", () => {
    expect(
      chargeLine(
        {
          ...base,
          amount: 2667,
          covers_from: "2026-12-18T00:00:00Z",
          covers_to: "2026-12-20T00:00:00Z",
          charge_when: "now",
          charge_on: "2026-12-14T09:00:00Z",
        },
        "M44",
      ),
    ).toBe(
      "You'll be charged HKD\u00a026.67 now for 18 Dec 2026 – 20 Dec 2026. From 20 Dec 2026, it is billed with your other entities.",
    );
  });

  it("no billing date yet: charged on the paid-up date, then monthly", () => {
    expect(
      chargeLine(
        {
          ...base,
          amount: 40000,
          covers_from: "2027-01-09T00:00:00Z",
          covers_to: "2027-02-09T00:00:00Z",
          charge_when: "paid_through",
          charge_on: "2027-01-09T00:00:00Z",
          anchor_is_new: true,
        },
        "M44",
      ),
    ).toBe(
      "No charge today. On 9 Jan 2027, you'll be charged HKD\u00a0400 for 9 Jan 2027 – 9 Feb 2027. From 9 Feb 2027, it renews monthly.",
    );
  });

  it("dates the line on the entity's own calendar, not UTC", () => {
    // 20:00 UTC on the 8th / 22nd is already the 9th / 23rd in Hong Kong.
    expect(
      chargeLine(
        {
          ...base,
          amount: 18065,
          covers_from: "2027-01-08T20:00:00Z",
          covers_to: "2027-01-22T20:00:00Z",
          charge_when: "renewal",
          charge_on: "2026-12-22T20:00:00Z",
        },
        "M44",
        "Asia/Hong_Kong",
      ),
    ).toBe(
      "No charge today. On 23 Dec 2026, your renewal adds M44 for 9 Jan 2027 – 23 Jan 2027: HKD\u00a0180.65. From 23 Jan 2027, it is billed with your other entities.",
    );
  });

  it("says nothing without a quote, or from an API that does not say when", () => {
    expect(chargeLine(null, "M44")).toBeNull();
    expect(chargeLine({ ...INCOMING_REQUEST.quote!, charge_when: undefined }, "M44")).toBeNull();
  });
});
