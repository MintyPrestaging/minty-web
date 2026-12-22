"use client";

/**
 * Page and error tracking for the hub, sign-in and sign-up (`@minty/shared/usageTracker`, the
 * user, 2026-12-22): a `page_view` with its load time and a `page_leave` per route, named by its
 * TEMPLATE (`/entity/[ref]/[slug]/settings/users`); errors from the shared pieces, the toasts
 * and the crash screen. The cookie token says who and which company - verified by accounts-api,
 * never trusted. Drawn once, in app/layout.tsx.
 */

import type { Module } from "@minty/shared/tracker";
import { UsageTracker } from "@minty/shared/usageTracker";

import { getAuth } from "@/lib/auth";
import { APP_VERSION, env } from "@/lib/env";

/** The two module tabs of a company's settings belong to their module. */
function moduleFor(template: string): Module | undefined {
  if (template.endsWith("/settings/petty-cash")) return "PETTY_CASH";
  if (template.endsWith("/settings/payment")) return "PAYMENT_REQUEST";
  return undefined;
}

export function UsageTrackerHost() {
  return (
    <UsageTracker
      app="minty_web"
      accountsApiUrl={env.ACCOUNTS_API_URL}
      appVersion={APP_VERSION}
      getToken={() => getAuth()?.token || undefined}
      getEntityId={() => getAuth()?.entityId || undefined}
      moduleFor={moduleFor}
    />
  );
}
