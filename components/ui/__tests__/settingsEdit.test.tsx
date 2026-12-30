// Settings cards are locked until "Edit" (the user, 2026-12-30): `useCardEdit` and the shared
// card's lock, over two stand-in cards inside one provider - the one-at-a-time rule, a draft put
// back opening its card, and no Edit for someone who may not change it.

import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { SettingsCard } from "@/components/ui/SettingsShell";
import {
  CancelButton,
  DoneButton,
  SettingsEditProvider,
  useCardEdit,
} from "@/components/ui/settingsEdit";
import { ToastProvider } from "@/components/ui/Toast";

/** A card held as a draft: a field, Save changes + Cancel while editing. */
function DraftCard({
  canEdit = true,
  restored = false,
  slowSave = false,
}: {
  canEdit?: boolean;
  /** Starts holding a draft put back (dirty from the first render). */
  restored?: boolean;
  /** The saved value follows the save a render late (a page that reads again). */
  slowSave?: boolean;
}) {
  const [saved, setSaved] = useState("Olive");
  const [value, setValue] = useState(restored ? "Olive Ltd" : "Olive");
  const dirty = value !== saved;
  const edit = useCardEdit("draft", { title: "Name", dirty, canEdit });
  const live = !!edit?.editing;
  return (
    <SettingsCard title="Name" edit={edit} readOnly={!canEdit}>
      <input
        aria-label="Name"
        value={value}
        disabled={!live}
        onChange={(e) => setValue(e.target.value)}
      />
      {live ? (
        <div>
          <button
            type="button"
            onClick={() => {
              edit?.stop();
              if (slowSave) setTimeout(() => setSaved(value), 0);
              else setSaved(value);
            }}
          >
            Save changes
          </button>
          <CancelButton
            onCancel={() => {
              setValue(saved);
              edit?.stop();
            }}
          />
        </div>
      ) : null}
    </SettingsCard>
  );
}

/** A card whose actions save at once: Done leaves. */
function ListCard() {
  const edit = useCardEdit("list", { title: "Contacts", canEdit: true });
  return (
    <SettingsCard title="Contacts" edit={edit}>
      {edit?.editing ? (
        <>
          <button type="button">Add a contact</button>
          <DoneButton onDone={edit.stop} />
        </>
      ) : null}
    </SettingsCard>
  );
}

function page(children: React.ReactNode) {
  return render(
    <ToastProvider>
      <SettingsEditProvider>{children}</SettingsEditProvider>
    </ToastProvider>,
  );
}

const region = (name: string) => screen.getByRole("region", { name });

describe("a settings card's lock", () => {
  it("opens locked: Edit at the title's right, the controls dead, no teal edge", () => {
    page(<DraftCard />);
    expect(screen.getByRole("button", { name: "Edit Name" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Name" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
    expect(region("Name")).not.toHaveAttribute("data-editing");
    expect(region("Name").className).toContain("border-set-edge");
  });

  it("Edit: the teal edge, the controls live, focus on the first one; Edit itself goes", async () => {
    page(<DraftCard />);
    await userEvent.click(screen.getByRole("button", { name: "Edit Name" }));
    expect(region("Name")).toHaveAttribute("data-editing");
    expect(region("Name").className).toContain("border-set-tab");
    expect(screen.getByRole("textbox", { name: "Name" })).toBeEnabled();
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Edit Name" })).toBeNull();
  });

  it("Cancel puts the saved value back and locks; focus goes back to Edit", async () => {
    page(<DraftCard />);
    await userEvent.click(screen.getByRole("button", { name: "Edit Name" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Name" }), " Ltd");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Olive");
    expect(screen.getByRole("textbox", { name: "Name" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Edit Name" })).toHaveFocus();
  });

  it("a save locks the card, and it stays locked while the saved value catches up", async () => {
    page(<DraftCard slowSave />);
    await userEvent.click(screen.getByRole("button", { name: "Edit Name" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Name" }), " Ltd");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await act(async () => new Promise((r) => setTimeout(r, 10)));
    expect(region("Name")).not.toHaveAttribute("data-editing");
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Olive Ltd");
  });

  it("Done locks a card whose actions save at once", async () => {
    page(<ListCard />);
    await userEvent.click(screen.getByRole("button", { name: "Edit Contacts" }));
    expect(screen.getByRole("button", { name: "Add a contact" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("button", { name: "Add a contact" })).toBeNull();
    expect(region("Contacts")).not.toHaveAttribute("data-editing");
  });

  it("one card at a time: a clean card locks as the other opens", async () => {
    page(
      <>
        <DraftCard />
        <ListCard />
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Edit Name" }));
    await userEvent.click(screen.getByRole("button", { name: "Edit Contacts" }));
    expect(region("Contacts")).toHaveAttribute("data-editing");
    expect(region("Name")).not.toHaveAttribute("data-editing");
  });

  it("one card at a time: unsaved changes refuse the other card's Edit, and say so", async () => {
    page(
      <>
        <DraftCard />
        <ListCard />
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Edit Name" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Name" }), " Ltd");
    await userEvent.click(screen.getByRole("button", { name: "Edit Contacts" }));
    expect(await screen.findByText("Save or cancel Name first.")).toBeInTheDocument();
    expect(region("Name")).toHaveAttribute("data-editing");
    expect(region("Contacts")).not.toHaveAttribute("data-editing");
  });

  it("someone who may not change the card gets no Edit", () => {
    page(<DraftCard canEdit={false} />);
    expect(screen.queryByRole("button", { name: "Edit Name" })).toBeNull();
    expect(screen.getByRole("textbox", { name: "Name" })).toBeDisabled();
  });

  it("a draft put back opens its card by itself", async () => {
    page(<DraftCard restored />);
    expect(await screen.findByRole("button", { name: "Save changes" })).toBeInTheDocument();
    expect(region("Name")).toHaveAttribute("data-editing");
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Olive Ltd");
  });

  it("outside a provider each card keeps its own lock", async () => {
    render(
      <ToastProvider>
        <DraftCard />
        <ListCard />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Edit Name" }));
    await userEvent.click(screen.getByRole("button", { name: "Edit Contacts" }));
    expect(region("Name")).toHaveAttribute("data-editing");
    expect(region("Contacts")).toHaveAttribute("data-editing");
  });
});
