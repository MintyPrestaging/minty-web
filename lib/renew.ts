/**
 * The hub's token renewed before it runs out (2026-12-25; it reloaded through the hand-off on a
 * lapsed token): `@minty/shared/renew` over this app's cookie (lib/auth.ts). Before every call
 * (lib/apiClient.ts) and every 30 s while a page is open (components/ui/TokenRenewalHost.tsx).
 * accounts-api renews the hub's token with its company read again, or without one (the entity
 * list), only while the Minty sign-in is open; a refusal changes nothing and the call's own 401
 * decides.
 */

import { createTokenRenewal } from "@minty/shared/renew";

import { getAuth, setAuth } from "@/lib/auth";
import { env } from "@/lib/env";

const renewal = createTokenRenewal({
  accountsApiUrl: env.ACCOUNTS_API_URL,
  getToken: () => getAuth()?.token,
  setToken: (fresh) => {
    const auth = getAuth();
    if (auth) setAuth(fresh, auth.entityId, auth.entityName);
  },
});

export const renewSoon = renewal.renewSoon;
export const startTokenRenewal = renewal.start;
/** Tests only: forget a renewal in flight. */
export const _resetRenewForTests = renewal.reset;
