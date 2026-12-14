// A click outside a dialog (on its backdrop) never closes it - only its own buttons and Escape
// do (the user, 2026-12-14). One test per frame: ModalFrame (every ConfirmDialog and question
// modal) and SettingsDialog (the Settings tabs' dialogs); SheetFrame is in features/subscription/__tests__.

import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ModalFrame } from "@/components/ui/ModalFrame";
import { SettingsDialog } from "@/components/ui/SettingsShell";

/** Clicks the layer around the dialog: the overlay itself or the backdrop laid behind the card. */
function clickOutside() {
  const dialog = screen.getByRole("dialog");
  const overlay = dialog.parentElement!;
  const backdrop = overlay.firstElementChild === dialog ? overlay : overlay.firstElementChild!;
  fireEvent.mouseDown(backdrop);
  fireEvent.click(backdrop);
}

describe("a click outside the dialog does not close it", () => {
  it("ModalFrame", async () => {
    const onDismiss = vi.fn();
    render(
      <ModalFrame labelledBy="t" busy={false} onDismiss={onDismiss} className="">
        <h2 id="t">Title</h2>
      </ModalFrame>,
    );
    clickOutside();
    expect(onDismiss).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("SettingsDialog", async () => {
    const onClose = vi.fn();
    render(
      <SettingsDialog title="Title" onClose={onClose} actions={<button type="button">OK</button>}>
        Body
      </SettingsDialog>,
    );
    clickOutside();
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
