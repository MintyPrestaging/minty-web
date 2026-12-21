"use client";

/**
 * The trial-ending reminder (owner, 2026-12-21): "Your free trial ends on 4 Jan" - add a card and
 * activate before then, or the subscription stops. On `ConfirmDialog` (every question modal is
 * minty-web's, 2026-11-17), the hourglass beside the title.
 *
 * - One company, the person its subscriber: "Add a card" (Manage subscriptions for it) and
 *   "Remind me later".
 * - One company, someone else its subscriber: whom to ask, and "Got it" alone.
 * - Several companies: one list - "Add a card" on the person's own, whom to ask on the others,
 *   each one's end date when they differ - and one way out: "Remind me later" when any is theirs,
 *   else "Got it".
 *
 * Every way out closes it until the next checkpoint (D-7, D-3, D-1), on the server.
 */

import Link from "next/link";

import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

import type { TrialReminderCompany } from "@/features/entities/api/trialReminder";
import {
  ADD_CARD,
  addCardHref,
  askSubscriber,
  closeLabel,
  KEEP_USING,
  longDay,
  paidFrom,
  reminderTitle,
  REMIND_LATER,
  sharedEnd,
} from "@/features/entities/lib/trialReminder";

export function TrialReminderDialog({
  companies,
  onAddCard,
  onClose,
}: {
  companies: TrialReminderCompany[];
  /** The person chose to add a card for this company. */
  onAddCard: (company: TrialReminderCompany) => void;
  onClose: () => void;
}) {
  const only = companies.length === 1 ? companies[0] : null;
  const subscriberOfOnly = only?.is_subscriber ?? false;

  return (
    <ConfirmDialog
      title={reminderTitle(companies)}
      image="hourglass"
      entityName={only?.name}
      busy={false}
      confirmLabel={subscriberOfOnly ? ADD_CARD : closeLabel(companies)}
      onConfirm={subscriberOfOnly && only ? () => onAddCard(only) : onClose}
      backLabel={REMIND_LATER}
      hideBack={!subscriberOfOnly}
      onBack={onClose}
    >
      <p>{paidFrom(companies)}</p>
      <p>{KEEP_USING}</p>
      {only && !only.is_subscriber ? <p>{askSubscriber(only)}</p> : null}
      {only ? null : <ReminderList companies={companies} onAddCard={onAddCard} />}
    </ConfirmDialog>
  );
}

function ReminderList({
  companies,
  onAddCard,
}: {
  companies: TrialReminderCompany[];
  onAddCard: (company: TrialReminderCompany) => void;
}) {
  const datesDiffer = sharedEnd(companies) === null;
  return (
    // A long list scrolls inside the card, so the way out stays on screen (one person in the live
    // data holds 18 such companies); focusable, so a keyboard can scroll it too.
    <ul
      aria-label="Entities on a free trial"
      tabIndex={0}
      className="-mx-1 flex max-h-[min(36vh,320px)] flex-col gap-3 overflow-y-auto px-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
    >
      {companies.map((company) => (
        <li
          key={company.id}
          className="flex flex-col gap-1 rounded-[12px] border border-border-default px-4 py-3"
        >
          <span className="break-words font-semibold text-text-link">{company.name}</span>
          {datesDiffer ? (
            <span className="text-sm text-text-secondary">
              Trial ends {longDay(company.trial_ends_on)}
            </span>
          ) : null}
          {company.is_subscriber ? (
            <Link
              href={addCardHref(company)}
              onClick={(event) => {
                // closed on the server first, then Manage subscriptions (the hook navigates)
                event.preventDefault();
                onAddCard(company);
              }}
              aria-label={`${ADD_CARD} for ${company.name}`}
              className="inline-flex min-h-11 items-center self-start font-semibold text-text-link underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
            >
              {ADD_CARD}
            </Link>
          ) : (
            <span className="text-sm">{askSubscriber(company)}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
