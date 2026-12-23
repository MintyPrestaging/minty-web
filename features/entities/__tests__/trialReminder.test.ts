import { describe, expect, it } from "vitest";

import type { TrialReminderCompany } from "@/features/entities/api/trialReminder";
import {
  addCardHref,
  askSubscriber,
  closeLabel,
  paidFrom,
  reminderTitle,
} from "@/features/entities/lib/trialReminder";

const ACME: TrialReminderCompany = {
  id: "e1",
  name: "Acme",
  trial_ends_on: "2027-01-04",
  checkpoint: "d7",
  is_subscriber: true,
  subscriber_name: "",
};

describe("trialReminder words", () => {
  it("names the shared end date as the owner wrote it", () => {
    expect(reminderTitle([ACME])).toBe("Your free trial ends on 4 Jan");
    expect(paidFrom([ACME])).toBe(
      "From 4 January 2027, your Minty subscription will move to a paid plan.",
    );
  });

  it("says the trials are ending when their dates differ", () => {
    const later = { ...ACME, id: "e2", trial_ends_on: "2027-01-25" };
    expect(reminderTitle([ACME, later])).toBe("Your free trials are ending");
  });

  it("tells an admin or accountant whom to ask, or the subscriber when nobody is named", () => {
    expect(askSubscriber({ ...ACME, is_subscriber: false, subscriber_name: "Bea Boss" })).toBe(
      "Please ask Bea Boss to add a card and activate the subscription for Acme.",
    );
    expect(askSubscriber({ ...ACME, is_subscriber: false, subscriber_name: "" })).toBe(
      "Please ask its subscriber to add a card and activate the subscription for Acme.",
    );
  });

  it("closes with Remind me later when any company is the person's, else Got it", () => {
    const theirs = { ...ACME, id: "e2", is_subscriber: false, subscriber_name: "Bea Boss" };
    expect(closeLabel([ACME, theirs])).toBe("Remind me later");
    expect(closeLabel([theirs])).toBe("Got it");
  });

  it("adds the card in Manage subscriptions, the company in view", () => {
    expect(addCardHref(ACME)).toBe("/subscription/subscriptions?entity=e1");
  });
});
