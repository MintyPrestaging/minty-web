"use client";

/**
 * Settings cards are locked until "Edit" (the user, 2026-12-30): a card on General, Petty Cash
 * Settings and Payment Settings opens view-only, with an Edit button at its title's right; only
 * after Edit do its change controls show, and the card being edited has a teal edge. A card held as
 * a draft leaves edit with Save changes (locks once the save went through) or Cancel (the saved
 * values back); a card whose actions each save at once leaves with Done.
 *
 * One card at a time: `SettingsEditProvider` (mounted by `SettingsShell`) holds the open card.
 * Edit on another card locks the open one - unless it has unsaved changes, when the toast says so
 * and the open card is scrolled to. A card whose browser draft is put back on load is dirty, and a
 * dirty card is never left locked: it opens by itself.
 *
 * Someone who may not change the card gets no Edit button (`canEdit` false): the grey card and the
 * tab's view-only line, as before. Outside a provider (a card rendered on its own in a test) each
 * card keeps its own state.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { Glyph } from "@/components/ui/Glyph";
import { SETTINGS_OUTLINE } from "@/components/ui/settingsButtons";
import { useToast } from "@/components/ui/Toast";

export const EDIT_COPY = {
  edit: "Edit",
  done: "Done",
  cancel: "Cancel",
  busyElsewhere: (title: string) => `Save or cancel ${title} first.`,
} as const;

/** The card being edited: its id, its title (for the toast) and whether it holds unsaved changes. */
type Open = { id: string; title: string; dirty: boolean } | null;

type EditContext = {
  open: Open;
  setOpen: (next: Open | ((prev: Open) => Open)) => void;
  /** Says why Edit was refused (the toast) - absent outside the provider. */
  refuse?: (title: string, id: string) => void;
};

const Ctx = createContext<EditContext | null>(null);

export function SettingsEditProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<Open>(null);
  const { showToast } = useToast();
  const refuse = useCallback(
    (title: string, id: string) => {
      showToast(EDIT_COPY.busyElsewhere(title), "warning");
      const el = document.querySelector<HTMLElement>(`[data-edit-card="${CSS.escape(id)}"]`);
      el?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    },
    [showToast],
  );
  const value = useMemo(() => ({ open, setOpen, refuse }), [open, refuse]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** What a card needs to draw its lock: `undefined` when the viewer may not change it. */
export type CardEdit = {
  id: string;
  title: string;
  editing: boolean;
  start: () => void;
  stop: () => void;
};

/**
 * A card's lock. `dirty` = the card holds changes not saved yet (a draft, an open inline form):
 * while it is true another card's Edit is refused, and a card that turns dirty while locked (a
 * draft put back) opens by itself.
 */
export function useCardEdit(
  id: string,
  { title, dirty = false, canEdit }: { title: string; dirty?: boolean; canEdit: boolean },
): CardEdit | undefined {
  const shared = useContext(Ctx);
  const [ownOpen, setOwnOpen] = useState<Open>(null);
  const open = shared ? shared.open : ownOpen;
  const setOpen = shared ? shared.setOpen : setOwnOpen;
  const refuse = shared?.refuse;
  const editing = canEdit && open?.id === id;

  // keep the provider's dirty flag in step with the card's
  useEffect(() => {
    if (!editing) return;
    setOpen((prev) => (prev && prev.id === id && prev.dirty !== dirty ? { ...prev, dirty } : prev));
  }, [editing, dirty, id, setOpen]);

  // a draft put back while locked: the card turning dirty opens it, unless another holds unsaved
  // changes. Only the turn counts: a save locks the card a moment before its draft follows the
  // saved values, and that is not a reason to open it again.
  const wasDirty = useRef(false);
  useEffect(() => {
    const rose = dirty && !wasDirty.current;
    wasDirty.current = dirty;
    if (!canEdit || !rose || editing) return;
    setOpen((prev) => (prev && prev.dirty ? prev : { id, title, dirty: true }));
  }, [canEdit, dirty, editing, id, title, setOpen]);

  // the card going away (a role change, a tab change) leaves nothing open behind it
  useEffect(() => () => setOpen((prev) => (prev && prev.id === id ? null : prev)), [id, setOpen]);

  const start = useCallback(() => {
    if (open && open.id !== id && open.dirty) {
      refuse?.(open.title, open.id);
      return;
    }
    setOpen({ id, title, dirty: false });
  }, [open, id, title, refuse, setOpen]);

  const stop = useCallback(() => {
    setOpen((prev) => (prev && prev.id === id ? null : prev));
  }, [id, setOpen]);

  return canEdit ? { id, title, editing, start, stop } : undefined;
}

/** The locked card's Edit button, at its title's right. */
export function EditButton({ edit }: { edit: CardEdit }) {
  return (
    <button
      type="button"
      data-edit-button=""
      className={`${SETTINGS_OUTLINE} shrink-0`}
      aria-label={`${EDIT_COPY.edit} ${edit.title}`}
      onClick={edit.start}
    >
      <Glyph name="edit" className="text-[18px]" />
      {EDIT_COPY.edit}
    </button>
  );
}

/** A card whose actions save at once leaves edit with Done. */
export function DoneButton({ onDone, disabled }: { onDone: () => void; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className={SETTINGS_OUTLINE} disabled={disabled} onClick={onDone}>
        {EDIT_COPY.done}
      </button>
    </div>
  );
}

/** Beside a draft card's Save: the saved values back, the card locked. */
export function CancelButton({ onCancel, disabled }: { onCancel: () => void; disabled?: boolean }) {
  return (
    <button type="button" className={SETTINGS_OUTLINE} disabled={disabled} onClick={onCancel}>
      {EDIT_COPY.cancel}
    </button>
  );
}
