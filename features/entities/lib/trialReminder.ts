/**
 * The trial-ending reminder's words (owner, 2026-12-21; Jayden's copy). Which companies, and
 * when, is minty-subscription-api's (`api/trialReminder.ts`).
 */

import { HUB_PATHS } from "@/lib/hubPaths";

import type { TrialReminderCompany } from "@/features/entities/api/trialReminder";

const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function parts(day: string): [number, number, number] {
  const [y, m, d] = day.split("-").map(Number);
  return [y, m, d];
}

/** "4 Jan" */
export function shortDay(day: string): string {
  const [, m, d] = parts(day);
  return `${d} ${SHORT[m - 1]}`;
}

/** "4 January 2027" */
export function longDay(day: string): string {
  const [y, m, d] = parts(day);
  return `${d} ${LONG[m - 1]} ${y}`;
}

/** The one end date every listed company shares, or null when they differ. */
export function sharedEnd(companies: TrialReminderCompany[]): string | null {
  const days = new Set(companies.map((c) => c.trial_ends_on));
  return days.size === 1 ? companies[0].trial_ends_on : null;
}

export const ADD_CARD = "Add a card";
export const REMIND_LATER = "Remind me later";
export const GOT_IT = "Got it";
export const KEEP_USING =
  "To keep using Minty without interruption, please add a payment card and activate your subscription.";

export function reminderTitle(companies: TrialReminderCompany[]): string {
  const day = sharedEnd(companies);
  return day ? `Your free trial ends on ${shortDay(day)}` : "Your free trials are ending";
}

/** "From 4 January 2027, your Minty subscription will move to a paid plan." */
export function paidFrom(companies: TrialReminderCompany[]): string {
  const day = sharedEnd(companies);
  return day
    ? `From ${longDay(day)}, your Minty subscription will move to a paid plan.`
    : "When each free trial below ends, its Minty subscription will move to a paid plan.";
}

/** What an admin or accountant who is not the subscriber is told. */
export function askSubscriber(company: TrialReminderCompany): string {
  return `Please ask ${company.subscriber_name || "its subscriber"} to add a card and activate the subscription for ${company.name}.`;
}

/** The way out: "Remind me later" when any company is the person's to act on, else "Got it". */
export function closeLabel(companies: TrialReminderCompany[]): string {
  return companies.some((c) => c.is_subscriber) ? REMIND_LATER : GOT_IT;
}

/** Manage subscriptions with the company brought into view (the countdown's own link). */
export function addCardHref(company: TrialReminderCompany): string {
  return `${HUB_PATHS.subscription}/subscriptions?entity=${encodeURIComponent(company.id)}`;
}
