/**
 * The trial-ending reminder (owner, 2026-12-21): minty-subscription-api decides which companies
 * and at which checkpoint (`GET /api/me/subscriptions/trial-reminder`: running trials that will
 * not convert, at D-7, D-3 or D-1 on the company's calendar, where the person is the subscriber or
 * accountant and up), and remembers that the person closed it (`POST .../dismiss`), on every
 * device, until the next checkpoint. Person-scoped: no company in the token.
 */

import { apiFetch } from "@/lib/apiClient";

export type TrialCheckpoint = "d7" | "d3" | "d1";

/** One company in the trial-ending reminder. */
export type TrialReminderCompany = {
  id: string;
  name: string;
  /** The trial's end on the company's calendar (YYYY-MM-DD). */
  trial_ends_on: string;
  checkpoint: TrialCheckpoint;
  /** Only the subscriber may add the card; everyone else is told whom to ask. */
  is_subscriber: boolean;
  /** The subscriber's name (else their address); empty for the subscriber, or when nobody holds it. */
  subscriber_name: string;
};

export async function fetchTrialReminder(signal?: AbortSignal): Promise<TrialReminderCompany[]> {
  const answer = await apiFetch<{ companies?: TrialReminderCompany[] }>(
    "/api/me/subscriptions/trial-reminder",
    { signal },
  );
  return answer?.companies ?? [];
}

/** "Remind me later" / "Got it": closed for these companies until their next checkpoint. */
export async function dismissTrialReminder(entityIds: string[]): Promise<void> {
  await apiFetch("/api/me/subscriptions/trial-reminder/dismiss", {
    method: "POST",
    json: { entity_ids: entityIds },
  });
}
