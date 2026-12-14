// ONE SUBSCRIBER = ONE BILLING ACCOUNT (owner, 2026-12-12) - the switch as it ships,
// `MULTI_BILLING_ACCOUNTS` off. The multi-account screens stay pinned by the other files, which
// turn it on. Here: a payer sees their oldest account only, is never offered another, never
// picks when there is one answer, and is offered a card for the one account when it cannot pay.
// AND ONE DEFAULT CARD, ANY NUMBER OF SAVED CARDS (Rebecca, 2026-12-12; corrected 2026-12-14),
// MANAGED ON THE BILLING PAGE ONLY: 08-B lists every saved card with the default marked, "+ Add
// card", and "Set as default" / "Change card" (its details) / "Remove"; everywhere else the
// default card is read only, with "Add card" only when there is none. On an account that owes,
// making a card the default, or correcting the default's details, first says the amount due will
// be charged to it. "Bill to" is the cardholder, and 07-D speaks of the card.

import { act, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setAuth } from "@/lib/auth";

import { ACCOUNTS } from "@/features/subscription/__fixtures__/billing";
import { fetchBillingAccounts, type BillingAccount } from "@/features/subscription/api/payerPortal";
import { BillingAccountCard } from "@/features/subscription/components/BillingOverviewPanels";
import {
  AccountPickerDialog,
  MoveCompanyDialog,
} from "@/features/subscription/components/BillingAccountDialogs";
import { TransferAccountPicker } from "@/features/subscription/components/SubscriptionRequestsPanels";
import {
  MULTI_BILLING_ACCOUNTS,
  NO_CARD_FOR_TRIAL,
  nominationChoice,
  renewableAccount,
} from "@/features/subscription/lib/billingAccounts";
import { oneAccountOnly } from "@/features/subscription/lib/billingAccountRule";
import { PaymentMethodsPanel } from "@/features/subscription/components/BillingPanels";
import { DefaultCardDialog } from "@/features/subscription/components/CardDialogs";
import { useBillingPage } from "@/features/subscription/hooks/useBillingPage";
import { useEditCard } from "@/features/subscription/hooks/useCardForm";
import {
  BILLING_ACCOUNT,
  cardMenu,
  cardRows,
  chargedNotice,
  defaultCardNotice,
  ENTITIES_ON_ACCOUNT,
  NO_ENTITIES_ON_ACCOUNT,
} from "@/features/subscription/lib/billing";
import {
  ACCOUNT_NOT_FOUND,
  ACCOUNTS_LOAD_FAILED,
  accountBilling,
  accountWallet,
  CARD_NOT_CHARGED,
  DETAILS_SAVE,
  NEW_BILLING_ACCOUNT,
  NO_ACCOUNT_BODY,
  NO_ACCOUNT_TITLE,
  NO_CARD_FOR_ADDRESS,
  OPEN_BILLING_ACCOUNT,
  SAVE_BILLING_ACCOUNT,
} from "@/features/subscription/lib/billingAccounts";
import { NO_ACCOUNT_FOR_CARD } from "@/features/subscription/api/payerPortal";
import { CARD_NOT_FOUND } from "@/features/subscription/hooks/useCardForm";
import {
  ADD_BILLING_ACCOUNT,
  BILLING_ACCOUNT_LABEL,
  TRANSFER_CHARGE_NOTE,
} from "@/features/subscription/lib/transfer";

const nav = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, replace: vi.fn(), back: vi.fn() }),
}));

vi.mock("@/features/subscription/components/CardCaptureForm", () => ({
  CardCaptureForm: () => <div data-testid="card-form" />,
  CardCapturePanel: () => <div data-testid="card-form" />,
}));

const OLDEST = ACCOUNTS.accounts[0]; // Company A Limited
const ONE = { ...ACCOUNTS, accounts: [OLDEST] };
const NO_CARD: BillingAccount = { ...OLDEST, card: null, cards: [], total: 0 };
const MASTER = OLDEST.cards[1]; // a saved card, not the default
const ONE_NO_CARD = { ...ACCOUNTS, accounts: [NO_CARD] };
const NONE = { ...ACCOUNTS, accounts: [] };
const NEXORA = "e-nexora-health-limited"; // on Company A

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("one billing account per payer", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    setAuth("h.eyJ1c2VyX2lkIjoidTEifQ.s", "", "");
  });
  afterEach(() => vi.unstubAllGlobals());

  it("ships off", () => {
    expect(MULTI_BILLING_ACCOUNTS).toBe(false);
  });

  it("every read of the accounts shows the oldest only", async () => {
    expect(ACCOUNTS.accounts.length).toBeGreaterThan(1);
    fetchMock.mockResolvedValue(reply(200, ACCOUNTS));

    const data = await fetchBillingAccounts();

    expect(data.accounts.map((a) => a.id)).toEqual([OLDEST.id]);
    expect(oneAccountOnly(NONE).accounts).toEqual([]);
  });

  it("the one account is offered a card when it has none to charge", () => {
    expect(renewableAccount(ONE_NO_CARD, NEXORA, { needCard: true })?.id).toBe(OLDEST.id);
    expect(renewableAccount(ONE, NEXORA, { needCard: true })).toBeNull();
    expect(NO_CARD_FOR_TRIAL).toBe("There's no card to charge yet. Add a card first.");
  });

  it("asked which account pays, with one that can: the card it is charged to, read only", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const { targets, picked } = nominationChoice(ONE, NEXORA);
    render(
      <AccountPickerDialog
        data={ONE}
        currentId={picked}
        targets={targets}
        onConfirm={onConfirm}
        onCardAdded={vi.fn()}
        onOpened={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const sheet = screen.getByRole("dialog", { name: "Payment method" });
    expect(within(sheet).getByText("Charged to")).toBeInTheDocument();
    expect(sheet.querySelector("[data-charged-to]")).toHaveTextContent("Visa 4121");
    // No account to choose, and none to open.
    expect(within(sheet).queryByRole("radio")).toBeNull();
    expect(within(sheet).queryByRole("button", { name: "New billing account" })).toBeNull();
    // Cards are managed on the Billing page only: no Change card, no picker, no Add card here.
    expect(within(sheet).queryByRole("button", { name: "Change card" })).toBeNull();
    expect(within(sheet).queryByRole("button", { name: "Add card" })).toBeNull();
    expect(within(sheet).queryByRole("radio")).toBeNull();
    await user.click(within(sheet).getByRole("button", { name: "Confirm" }));
    expect(onConfirm).toHaveBeenCalledWith(OLDEST.id);
  });

  it("what charging the amount due did is said in words", () => {
    expect(defaultCardNotice({ status: "paid" })?.text).toBe(
      "This card is your default now, and the amount due was paid.",
    );
    expect(defaultCardNotice({ status: "failed" })?.tone).toBe("error");
    expect(defaultCardNotice(null)).toBeNull();
    expect(chargedNotice("paid")).toEqual({
      tone: "ok",
      text: "The amount due was paid on this card.",
    });
    expect(chargedNotice("failed")?.tone).toBe("error");
    expect(chargedNotice("nothing_owed")).toBeNull();
    expect(chargedNotice(null)).toBeNull();
  });

  it("a refusal of that confirm is said on the sheet, with no new account", () => {
    const { targets, picked } = nominationChoice(ONE, NEXORA);
    render(
      <AccountPickerDialog
        data={ONE}
        currentId={picked}
        targets={targets}
        error="That didn't go through."
        onConfirm={vi.fn()}
        onOpened={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const sheet = screen.getByRole("dialog", { name: "Payment method" });
    expect(within(sheet).getByRole("alert")).toHaveTextContent("That didn't go through.");
    expect(within(sheet).queryByRole("button", { name: "New billing account" })).toBeNull();
  });

  it("the one account with no card: Confirm stays ready and opens Add card", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const { targets, picked } = nominationChoice(ONE_NO_CARD, NEXORA, { needCard: true });
    render(
      <AccountPickerDialog
        data={ONE_NO_CARD}
        currentId={picked}
        targets={targets}
        renewable={renewableAccount(ONE_NO_CARD, NEXORA, { needCard: true })}
        onCardAdded={vi.fn()}
        onConfirm={onConfirm}
        onOpened={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const sheet = screen.getByRole("dialog", { name: "Payment method" });
    expect(within(sheet).getByRole("button", { name: "Confirm" })).toBeEnabled();
    await user.click(within(sheet).getByRole("button", { name: "Add card" }));
    expect(screen.getByRole("dialog", { name: "Add card" })).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("Confirm with no card opens the Add card form, not onConfirm", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const { targets, picked } = nominationChoice(ONE_NO_CARD, NEXORA, { needCard: true });
    render(
      <AccountPickerDialog
        data={ONE_NO_CARD}
        currentId={picked}
        targets={targets}
        renewable={renewableAccount(ONE_NO_CARD, NEXORA, { needCard: true })}
        onCardAdded={vi.fn()}
        onConfirm={onConfirm}
        onOpened={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    await user.click(
      within(screen.getByRole("dialog", { name: "Payment method" })).getByRole("button", {
        name: "Confirm",
      }),
    );
    expect(screen.getByRole("dialog", { name: "Add card" })).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("a payer with no account still opens one - as Add card", () => {
    render(
      <AccountPickerDialog
        data={NONE}
        currentId={null}
        targets={[]}
        onConfirm={vi.fn()}
        onOpened={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole("dialog", { name: "Add card" })).toBeInTheDocument();
    expect(screen.queryByText(/billing account/i)).toBeNull();
  });

  it("handed several accounts, the sheet is still ONE card - the company's own", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const second = ACCOUNTS.accounts[1];
    const { targets } = nominationChoice(ACCOUNTS, NEXORA);
    render(
      <AccountPickerDialog
        data={ACCOUNTS}
        currentId={second.id}
        targets={targets}
        onConfirm={onConfirm}
        onCardAdded={vi.fn()}
        onOpened={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const sheet = screen.getByRole("dialog", { name: "Payment method" });
    expect(within(sheet).queryByRole("radio")).toBeNull();
    expect(within(sheet).queryByRole("button", { name: /billing account/i })).toBeNull();
    expect(within(sheet).queryByText(/billing account/i)).toBeNull();
    // The company's own account's card - not the oldest's.
    expect(sheet.querySelector("[data-charged-to]")).toHaveTextContent(
      `${second.card?.brand_label} ${second.card?.last4}`,
    );
    const confirm = within(sheet).getByRole("button", { name: "Confirm" });
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith(second.id);
  });

  it("asked only to SHOW the accounts (no targets), still one card and no list", () => {
    render(
      <AccountPickerDialog
        data={ACCOUNTS}
        currentId={null}
        onConfirm={vi.fn()}
        onOpened={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const sheet = screen.getByRole("dialog", { name: "Payment method" });
    expect(within(sheet).queryByRole("radio")).toBeNull();
    expect(sheet.querySelector("[data-charged-to]")).toHaveTextContent("Visa 4121");
  });

  it("moving a company between accounts draws nothing", () => {
    const { container } = render(
      <MoveCompanyDialog
        data={ACCOUNTS}
        busy={false}
        error={null}
        onMove={vi.fn()}
        onOpened={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("the words name the card, never a billing account", () => {
    for (const text of [
      NEW_BILLING_ACCOUNT,
      SAVE_BILLING_ACCOUNT,
      DETAILS_SAVE,
      NO_ACCOUNT_TITLE,
      NO_ACCOUNT_BODY,
      OPEN_BILLING_ACCOUNT,
      ACCOUNTS_LOAD_FAILED,
      ACCOUNT_NOT_FOUND,
      CARD_NOT_CHARGED,
      NO_CARD_FOR_ADDRESS,
      ENTITIES_ON_ACCOUNT,
      NO_ENTITIES_ON_ACCOUNT,
      BILLING_ACCOUNT,
      NO_ACCOUNT_FOR_CARD,
      CARD_NOT_FOUND,
    ]) {
      expect(text).not.toMatch(/billing account/i);
    }
    expect(NEW_BILLING_ACCOUNT).toBe("Add card");
    expect(SAVE_BILLING_ACCOUNT).toBe("Save card");
  });

  it("08-A's card: the name is text, and clicking the card opens nothing", async () => {
    const user = userEvent.setup();
    const onPick = vi.fn();
    const onMove = vi.fn();
    render(
      <BillingAccountCard
        next={{
          billTo: "Company A Limited",
          email: null,
          addressLines: [],
          date: "1 Jan 2027",
          amount: null,
          estimated: false,
          failed: false,
          failedNames: [],
        }}
        accountsFailed={false}
        notice={null}
        onPick={onPick}
        onMove={onMove}
        onOpen={vi.fn()}
        onRetry={vi.fn()}
      />,
    );

    const card = screen.getByRole("region", { name: "Payment method" });
    expect(within(card).queryByRole("button", { name: /Change billing account/ })).toBeNull();
    expect(within(card).queryByRole("button", { name: /Choose which billing account/ })).toBeNull();
    await user.click(within(card).getByText("Company A Limited"));
    expect(onPick).not.toHaveBeenCalled();
    expect(onMove).not.toHaveBeenCalled();
    // Nothing failed: the next billing date.
    expect(card).toHaveTextContent(/Next Billing Date\s*1 Jan 2027/);
    expect(card).not.toHaveTextContent("Due Immediately");
  });

  it("the handover's picker offers a new account only to a payer with none", () => {
    const props = {
      accountId: null,
      busy: false,
      actionError: null,
      onPick: vi.fn(),
      onAdd: vi.fn(),
      onConfirm: vi.fn(),
    };
    const { rerender } = render(
      <TransferAccountPicker {...props} targets={[{ account: OLDEST, block: null }]} />,
    );
    expect(screen.queryByRole("button", { name: "Add card" })).toBeNull();

    rerender(<TransferAccountPicker {...props} targets={[]} />);
    expect(screen.getByRole("button", { name: "Add card" })).toBeInTheDocument();
  });

  it("08-B: every saved card, the default marked, + Add card", async () => {
    const user = userEvent.setup();
    const onMenu = vi.fn();
    const onAdd = vi.fn();
    const rows = cardRows(accountWallet(OLDEST));
    render(
      <PaymentMethodsPanel
        rows={rows}
        shown={rows}
        expanded={false}
        showMore={null}
        busy={false}
        actionError={null}
        menuFor={cardMenu}
        onMenu={onMenu}
        onToggle={vi.fn()}
        onAdd={onAdd}
        onPick={vi.fn()}
      />,
    );

    const panel = screen.getByRole("region", { name: "Payment Methods" });
    expect(panel.querySelectorAll("[data-card]")).toHaveLength(2);
    expect(panel.querySelector(`[data-card="${OLDEST.default_id}"]`)).toHaveAttribute(
      "data-chip",
      "default",
    );
    await user.click(within(panel).getByRole("button", { name: "+ Add card" }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    // A saved card: Set as default, Change card (its details), and Remove.
    await user.click(
      within(panel).getByRole("button", { name: "Update card · Mastercard ending in 4651" }),
    );
    expect(screen.getAllByRole("menuitem").map((m) => m.textContent)).toEqual([
      "Set as default",
      "Change card",
      "Remove",
    ]);
    await user.click(screen.getByRole("menuitem", { name: "Set as default" }));
    expect(onMenu).toHaveBeenCalledWith(expect.objectContaining({ card: MASTER }), "set_default");
  });

  it("08-B with no card: Add card", () => {
    render(
      <PaymentMethodsPanel
        rows={[]}
        shown={[]}
        expanded={false}
        showMore={null}
        busy={false}
        actionError={null}
        menuFor={cardMenu}
        onMenu={vi.fn()}
        onToggle={vi.fn()}
        onAdd={vi.fn()}
        onPick={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Add card" })).toBeInTheDocument();
  });

  it("08-B: on an account that owes, Set as default asks first, with the amount due", async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname === "/api/me/billing/accounts/default-card") {
        return reply(200, {
          ...ONE,
          accounts: [{ ...OLDEST, default_id: MASTER.id, past_due: false, failed_bill: null }],
          retry: { status: "paid", settled: ["in_1"] },
        });
      }
      if (url.pathname === "/api/me/billing/accounts" && init?.method !== "POST") {
        return reply(200, ONE);
      }
      return reply(200, { invoices: [], total: 0, page: 1, pages: 1, per_page: 10 });
    });
    const { result } = renderHook(() => useBillingPage());
    await waitFor(() => expect(result.current.status).toBe("ready"));
    const master = result.current.rows.find((r) => r.card.id === MASTER.id)!;

    act(() => result.current.onMenu(master, "set_default"));
    expect(result.current.defaulting).toMatchObject({
      card: { id: MASTER.id },
      amount: OLDEST.failed_bill?.amount,
    });
    const posted = () =>
      fetchMock.mock.calls.filter(([u]) => String(u).includes("/default-card")).length;
    expect(posted()).toBe(0);

    await act(async () => result.current.confirmDefault());
    expect(posted()).toBe(1);
    expect(result.current.defaulting).toBeNull();
    expect(result.current.defaultNotice).toEqual({
      tone: "ok",
      text: "This card is your default now, and the amount due was paid.",
    });
    await waitFor(() => expect(result.current.account?.default_id).toBe(MASTER.id));
  });

  it("Change card on the default of an account that owes asks first, then charges it", async () => {
    nav.push.mockClear();
    const posts: Record<string, unknown>[] = [];
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname === "/api/me/billing/payment-methods") {
        return reply(200, accountWallet(OLDEST));
      }
      if (url.pathname === "/api/me/billing/accounts") return reply(200, ONE);
      if (url.pathname === "/api/me/billing/payment-methods/update") {
        posts.push(JSON.parse(String(init?.body)));
        return reply(200, { ...accountWallet(OLDEST), retry: { status: "paid" } });
      }
      throw new Error(`unexpected ${url.pathname}`);
    });
    const { result } = renderHook(() =>
      useEditCard({ cardId: OLDEST.default_id, accountId: OLDEST.id }),
    );
    await waitFor(() => expect(result.current.status).toBe("ready"));
    act(() => result.current.setField("expYear", "31"));

    await act(async () => result.current.save());
    expect(result.current.asking).toBe(OLDEST.failed_bill?.amount);
    expect(posts).toEqual([]);

    await act(async () => result.current.confirmCharge());
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({ payment_method: OLDEST.default_id, charge_due: true });
    expect(nav.push).toHaveBeenCalledWith(expect.stringContaining("charged=paid"));
  });

  it("Change card on a saved card that is not the default charges nothing and asks nothing", async () => {
    nav.push.mockClear();
    const posts: Record<string, unknown>[] = [];
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname === "/api/me/billing/payment-methods") {
        return reply(200, accountWallet(OLDEST));
      }
      if (url.pathname === "/api/me/billing/accounts") return reply(200, ONE);
      posts.push(JSON.parse(String(init?.body)));
      return reply(200, { ...accountWallet(OLDEST), retry: null });
    });
    const { result } = renderHook(() => useEditCard({ cardId: MASTER.id, accountId: OLDEST.id }));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    act(() => result.current.setField("expYear", "31"));

    await act(async () => result.current.save());
    expect(result.current.asking).toBeNull();
    expect(posts).toHaveLength(1);
    expect(posts[0]).not.toHaveProperty("charge_due");
    expect(nav.push).toHaveBeenCalledWith(expect.not.stringContaining("charged="));
  });

  it("the confirm for a corrected default names the card and the amount, not a new default", () => {
    render(
      <DefaultCardDialog
        details
        prompt={{ card: OLDEST.cards[0], amount: "HKD 3,013.34" }}
        busy={false}
        error={null}
        onConfirm={vi.fn()}
        onBack={vi.fn()}
      />,
    );
    const dialog = screen.getByRole("dialog", { name: "Charge the amount due to this card?" });
    expect(dialog).not.toHaveTextContent("All your entities");
    expect(dialog).toHaveTextContent(
      "If you confirm, the total amount due (HKD 3,013.34) will be charged to this card.",
    );
  });

  it("the confirm names the card and the amount", () => {
    render(
      <DefaultCardDialog
        prompt={{ card: MASTER, amount: "HKD 3,013.34" }}
        busy={false}
        error={null}
        onConfirm={vi.fn()}
        onBack={vi.fn()}
      />,
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Mastercard 4651");
    expect(dialog).toHaveTextContent("All your entities will be charged to this card.");
    expect(dialog).toHaveTextContent(
      "If you confirm, the total amount due (HKD 3,013.34) will be charged to this card.",
    );
  });

  it("Bill to is the name on the card, never the account's label", () => {
    const account = { ...OLDEST, name: "Success", bill_to_name: "Jane Cardholder" };

    expect(accountBilling(ONE, account).billTo).toBe("Jane Cardholder");
    // An API from before the field: the account's name, as before.
    expect(accountBilling(ONE, { ...OLDEST, bill_to_name: undefined }).billTo).toBe(OLDEST.name);
  });

  it("07-D speaks of the card, not of an account", () => {
    expect(BILLING_ACCOUNT_LABEL).toBe("Payment method");
    expect(ADD_BILLING_ACCOUNT).toBe("Add card");
    expect(TRANSFER_CHARGE_NOTE).toBe(
      "Subscription will be charged to your card from the date that transfer is completed.",
    );
  });
});
