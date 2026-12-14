# features/auth — sign-in

The sign-in page (phase 2, 2026-10-05): `/login` (log in, `?invite=&email=&fn=&ln=`), `/signup`
(make an account - its own route since 2026-10-09; `proxy.ts` 307s the old `/login?mode=signup`
there), `/login/confirm` (the emailed code) and `/login/switch?m=` (2026-12-14).

`/login/switch` is for an email's button opened while someone else is signed in. It says "This
email was sent to b@…. You're signed in as a@…" and offers two buttons:

- **Sign in as b@…** posts `m` to accounts-api's `/auth/switch-account` through
  `lib/logout.switchAccount`. That signs out and goes back to the email's link.
- **Stay as a@…** goes to the entity list.

The two addresses come from `GET /auth/switch`, never from the address bar. Detail: accounts-api's
`docs/features/authentication.md` §2.4.

Until phase 2, Flask's `/` + `/register` and
minty-onboarding-web's `/auth` + `/auth/confirm`; those forward here now. Flask stays the identity
behind it - this feature only talks to Flask's `/auth/email/*`, `/legal/*`, `/auth/notices`, `/auth/switch` and
navigates to `/xero_auth`. The system-wide picture: `minty-accounts-api/docs/features/authentication.md` §2.

```
index.ts        THE public surface: LoginPage, SignUpPage, LoginConfirmPage, LoginSwitchPage, AUTH_BASE_PATH,
                AUTH_SIGNUP_PATH
api/            signIn.ts - every Flask call (no bearer, no re-handoff; ApiError with Flask's sentence),
                flaskDestination (a verify's hand-off is followed only on Flask's origin), xeroSignInUrl,
                readNotices, readSwitch, inviteOwesTerms, signUpTerms (Flask names the live version at
                /legal/current, this app supplies its text - lib/legal/, since 2026-10-12)
hooks/          useSignInNotices - Flask's flashes from the way here (?flash=), as the hub's toasts
lib/            paths.ts (the mount, once), arrival.ts (the query, read once; `next` kept only as a
                path on the site), handover.ts (/login -> /login/confirm in sessionStorage; maskEmail)
components/     AuthShell (the bar with the mark, the narrow column, the form classes), CodeInput
routes/         LoginPages (the mounted routes, Suspense), LoginScreen, ConfirmScreen, SwitchScreen
__tests__/      the re-export guard, LoginScreen, ConfirmScreen
```

Shared pieces it uses: `components/ui/legal/` (the tick boxes and the full-screen viewer, shared
with the acceptance page) through `features/auth/components/SignUpTermsPopup`, `components/ui/Toast`, `lib/emailInput`, `lib/handoff.leaveTo`,
`lib/apiClient.ApiError`. `/login` is an open path (`lib/hubPaths.ts` `OPEN_PATHS`): no cookie,
no Terms gate.

**Extraction:** `git mv features/auth app/` in the accounts app, point `@/lib` and
`@/components/ui` at `@minty/shared`, and drop `/login` from this app's `OPEN_PATHS`.
