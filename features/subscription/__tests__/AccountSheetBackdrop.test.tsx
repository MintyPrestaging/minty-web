// A click outside the billing-account sheet never closes it (the user, 2026-12-14).

import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SheetFrame } from "@/features/subscription/components/AccountSheet";

/** Clicks the layer around the dialog: the overlay itself or the backdrop laid behind the card. */
function clickOutside() {
  const dialog = screen.getByRole("dialog");
  const overlay = dialog.parentElement!;
  const backdrop = overlay.firstElementChild === dialog ? overlay : overlay.firstElementChild!;
  fireEvent.mouseDown(backdrop);
  fireEvent.click(backdrop);
}

describe("a click outside the dialog does not close it", () => {
  it("SheetFrame", async () => {
    const onDismiss = vi.fn();
    render(
      <SheetFrame size="list" label="Sheet" busy={false} onClose={onDismiss} onDismiss={onDismiss}>
        Body
      </SheetFrame>,
    );
    clickOutside();
    expect(onDismiss).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
