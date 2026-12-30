"use client";

/**
 * A company settings tab's frame (Figma 353:999, owner 2026-11-10): the shared settings page
 * (`components/ui/SettingsPage`) with the tabs this company has - the page's own module list once
 * it is here, the token's claims until then (`lib/moduleClaims.ts`) - and the pieces every tab's
 * content is built from: the white card, the view-only line, the loading state and the dialog.
 */

import { useEffect, useId, useMemo, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { SettingsPage } from "@/components/ui/SettingsPage";
import type { CompanySettingsTab } from "@/lib/hubPaths";
import { getModuleClaims, type ModuleClaims } from "@/lib/moduleClaims";
import { EditButton, SettingsEditProvider, type CardEdit } from "@/components/ui/settingsEdit";
import { sectionId } from "@/lib/settingsTabs";

export function SettingsShell({
  company,
  modules,
  tab,
  children,
}: {
  company: { id: string; name: string };
  /** The company's module codes, once the page has them. */
  modules: string[] | null;
  tab: CompanySettingsTab;
  children: ReactNode;
}) {
  const access = useMemo<ModuleClaims>(
    () =>
      modules
        ? {
            pettyCash: modules.includes("PETTY_CASH"),
            billing: modules.includes("PAYMENT_REQUEST"),
          }
        : getModuleClaims(),
    [modules],
  );
  return (
    <SettingsPage company={company} access={access} tab={tab}>
      <SettingsEditProvider>{children}</SettingsEditProvider>
    </SettingsPage>
  );
}

/**
 * The frames' card: white, a hairline edge, radius 14, its title and line, then its body. A card
 * with a title is a region named by it, so a screen reader can list and jump between the cards,
 * and it is a section of the side rail (`SettingsRail`) under its title - or `railTitle` when the
 * title is more than words (Entity name's red *).
 */
export function SettingsCard({
  title,
  railTitle,
  titleId,
  lead,
  readOnly = false,
  action,
  edit,
  children,
}: {
  title?: ReactNode;
  /** The card's name in the side rail when `title` is not plain text. */
  railTitle?: string;
  /** Set when the card's title names a control inside it (SET-G's name field). */
  titleId?: string;
  lead?: ReactNode;
  readOnly?: boolean;
  /** A control at the title's right (Invite). */
  action?: ReactNode;
  /**
   * The card's lock (`useCardEdit`, the user 2026-12-30): locked, an Edit button at the title's
   * right; being edited, a teal edge (the focus role). Absent = the viewer may not change the card (no Edit).
   */
  edit?: CardEdit;
  children: ReactNode;
}) {
  const ownId = useId();
  const headingId = titleId ?? ownId;
  const inRail = railTitle ?? (typeof title === "string" ? title : undefined);
  const sectionRef = useRef<HTMLElement>(null);
  const editing = edit?.editing ?? false;
  const wasEditing = useRef(editing);
  // Edit pressed: focus to the card's first control; edit left: back to its Edit button - unless
  // focus already went elsewhere (another card's Edit opened that card).
  useEffect(() => {
    const el = sectionRef.current;
    const was = wasEditing.current;
    wasEditing.current = editing;
    if (!el || was === editing) return;
    if (editing) {
      firstControl(el)?.focus();
    } else {
      const active = document.activeElement;
      if (!active || active === document.body || el.contains(active)) {
        el.querySelector<HTMLElement>("[data-edit-button]")?.focus();
      }
    }
  }, [editing]);
  const controls =
    edit && !edit.editing ? (
      <div className="flex shrink-0 items-start gap-2">
        <EditButton edit={edit} />
        {action}
      </div>
    ) : (
      action
    );
  return (
    <section
      ref={sectionRef}
      aria-labelledby={title ? headingId : undefined}
      id={inRail ? sectionId(inRail) : undefined}
      data-settings-section={inRail}
      data-edit-card={edit?.id}
      data-editing={editing ? "" : undefined}
      className={`flex min-w-0 scroll-mt-[var(--settings-offset,0px)] flex-col gap-4 rounded-[14px] border p-5 focus:outline-none sm:p-6 ${editing ? "border-set-tab ring-1 ring-set-tab" : "border-set-edge"} ${readOnly ? "bg-set-pill" : "bg-surface-card"}`}
    >
      {title || lead || controls ? (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            {title ? (
              <h3 id={headingId} className="text-base font-bold text-set-ink">
                {title}
              </h3>
            ) : null}
            {lead ? <p className="text-[13px] text-set-ink-2">{lead}</p> : null}
          </div>
          {controls}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** The first control a card in edit offers: a field, else a button (not a search box or a fold). */
function firstControl(el: HTMLElement): HTMLElement | null {
  const usable = (n: HTMLElement) =>
    !n.hasAttribute("disabled") &&
    n.getAttribute("type") !== "search" &&
    !n.hasAttribute("aria-expanded") &&
    !n.closest("[hidden]");
  const fields = Array.from(el.querySelectorAll<HTMLElement>("input, select, textarea"));
  const buttons = Array.from(el.querySelectorAll<HTMLElement>("button, [role=checkbox]"));
  return (
    fields.find((n) => usable(n) && !(n as HTMLInputElement).placeholder?.startsWith("Search")) ??
    buttons.find(usable) ??
    null
  );
}

/** Why the controls are dead: a quiet line above the cards. */
export function ReadOnlyNotice({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-center gap-2 rounded-[12px] border border-set-line bg-set-pill px-4 py-3 text-[13px] text-set-ink-2"
    >
      <span
        className="material-symbols-outlined shrink-0 text-[18px] leading-none text-set-mute"
        aria-hidden
      >
        visibility
      </span>
      <span>{children}</span>
    </div>
  );
}

export function LoadState({
  status,
  error,
  onRetry,
}: {
  status: "loading" | "error";
  error?: string;
  onRetry: () => void;
}) {
  return status === "loading" ? (
    <p className="mt-6 text-center text-sm text-set-mute" role="status">
      Loading…
    </p>
  ) : (
    <div className="mt-6 text-center" role="alert">
      <p className="text-sm text-set-danger-ink">{error}</p>
      <button
        type="button"
        className="mt-2 min-h-11 text-sm text-set-ink-2 underline"
        onClick={onRetry}
      >
        Try again
      </button>
    </div>
  );
}

/**
 * The frames' dialog (SET-1b, SET-2b): the #111313 scrim at 48%, a white card (radius 16, 460px,
 * full width less the gutter on a phone), its title, its words and its buttons on the right.
 * Escape and the scrim close it unless `busy`; focus starts on the first button and comes back
 * to whatever opened it. Over the sidebar drawer (z-200).
 */
export function SettingsDialog({
  title,
  busy = false,
  onClose,
  actions,
  children,
}: {
  title: string;
  busy?: boolean;
  onClose: () => void;
  actions: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    card.current?.querySelector<HTMLElement>("button, a[href]")?.focus();
    return () => opener?.focus?.();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[210] flex items-center justify-center p-4">
      {/* A click on the backdrop never closes it (the user, 2026-12-14); Escape and its buttons do. */}
      <div aria-hidden="true" className="absolute inset-0 bg-overlay-scrim" />
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex w-full max-w-[460px] flex-col gap-3 rounded-[16px] bg-surface-raised px-5 pt-6 pb-5 shadow-[0_12px_32px_rgba(0,0,0,0.16)] sm:px-7 sm:pt-7 sm:pb-6"
      >
        <h2 id={titleId} className="text-lg font-bold text-set-ink">
          {title}
        </h2>
        <div className="text-sm text-set-ink-2">{children}</div>
        <div className="flex flex-wrap justify-end gap-3 pt-3">{actions}</div>
      </div>
    </div>,
    document.body,
  );
}
