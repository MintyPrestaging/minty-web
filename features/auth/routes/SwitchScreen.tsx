"use client";

/**
 * `/login/switch?m=` - an email's button opened while someone else is signed in (2026-12-14).
 * accounts-api's hand-off saw the email's `for=` name another account and sent the browser here
 * instead of the page (`hub/recipient.py`): "This email was sent to <them>. You're signed in as
 * <you>." Sign in as them - out, then back to the email's link, which opens the sign-in page with
 * their address filled in and carries on to the page (`lib/logout.switchAccount`) - or stay as
 * you, on your entity list. `m` names the choice accounts-api parked (15 minutes, one use); the
 * addresses come from it, never from the address bar.
 */

import { useEffect, useState } from "react";

import { ApiError } from "@/lib/apiClient";
import { HUB_HOME } from "@/lib/hubPaths";
import { switchAccount } from "@/lib/logout";

import { readSwitch, type EmailSwitch } from "@/features/auth/api/signIn";
import {
  AUTH_ERROR,
  AUTH_GHOST,
  AUTH_PRIMARY,
  AuthHeading,
  AuthShell,
} from "@/features/auth/components/AuthShell";

export const SWITCH_COPY = {
  title: "This email was for someone else",
  sentTo: "This email was sent to",
  signedInAs: "You're signed in as",
  signInAs: (email: string) => `Sign in as ${email}`,
  stayAs: (email: string) => `Stay as ${email}`,
  leaving: "Signing out…",
  loading: "Checking the link…",
  gone: "That link has run out. Open the email's button again.",
  toEntities: "Go to your entities",
} as const;

type State =
  { kind: "loading" } | { kind: "ready"; choice: EmailSwitch } | { kind: "gone"; message: string };

export function SwitchScreen({ choice: key }: { choice: string }) {
  const [state, setState] = useState<State>(() =>
    key ? { kind: "loading" } : { kind: "gone", message: SWITCH_COPY.gone },
  );
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!key) return;
    let live = true;
    readSwitch(key).then(
      (choice) => {
        if (live) setState({ kind: "ready", choice });
      },
      (err: unknown) => {
        if (!live) return;
        // accounts-api's own sentence (lapsed, used, unreachable); anything else is a bug: say so.
        if (!(err instanceof ApiError)) console.error("[switch] reading the choice failed", err);
        setState({
          kind: "gone",
          message: err instanceof ApiError ? err.message : SWITCH_COPY.gone,
        });
      },
    );
    return () => {
      live = false;
    };
  }, [key]);

  return (
    <AuthShell>
      <AuthHeading
        title={SWITCH_COPY.title}
        lead={state.kind === "loading" ? SWITCH_COPY.loading : ""}
      />
      {state.kind === "ready" && (
        <>
          <div className="flex flex-col gap-2 text-center text-[15px] text-ink">
            <p>
              {SWITCH_COPY.sentTo}{" "}
              <strong className="wrap-anywhere font-semibold">{state.choice.toEmail}</strong>.
            </p>
            <p>
              {SWITCH_COPY.signedInAs}{" "}
              <strong className="wrap-anywhere font-semibold">{state.choice.youEmail}</strong>.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              className={`${AUTH_PRIMARY} h-auto py-3 text-center wrap-anywhere`}
              disabled={leaving}
              onClick={() => {
                setLeaving(true);
                void switchAccount(key);
              }}
            >
              {leaving ? SWITCH_COPY.leaving : SWITCH_COPY.signInAs(state.choice.toEmail)}
            </button>
            <a href={HUB_HOME} className={`${AUTH_GHOST} h-auto py-3 text-center wrap-anywhere`}>
              {SWITCH_COPY.stayAs(state.choice.youEmail)}
            </a>
          </div>
        </>
      )}
      {state.kind === "gone" && (
        <>
          <p className={AUTH_ERROR} role="alert">
            {state.message}
          </p>
          <a href={HUB_HOME} className={AUTH_GHOST}>
            {SWITCH_COPY.toEntities}
          </a>
        </>
      )}
    </AuthShell>
  );
}
