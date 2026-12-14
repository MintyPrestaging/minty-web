// `/login/switch`: an email's button opened while someone else is signed in (2026-12-14). The
// two addresses come from accounts-api's parked choice; "Sign in as" posts the choice to
// `/auth/switch-account`; "Stay as" is the entity list; a lapsed choice says so.

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { env } from "@/lib/env";

import { SWITCH_COPY, SwitchScreen } from "@/features/auth/routes/SwitchScreen";

const switchAccount = vi.fn();
vi.mock("@/lib/logout", () => ({ switchAccount: (m: string) => switchAccount(m) }));

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  switchAccount.mockReset();
});

describe("SwitchScreen", () => {
  it("names both people and signs in as the one the email was for", async () => {
    fetchMock.mockResolvedValue(json({ to_email: "bee@test.com", you_email: "ann@test.com" }));
    render(<SwitchScreen choice="key-1" />);

    expect(await screen.findByText("bee@test.com")).toBeInTheDocument();
    expect(screen.getByText("ann@test.com")).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(`${env.ACCOUNTS_API_URL}/auth/switch?m=key-1`);
    expect((init as RequestInit).credentials).toBe("omit");

    expect(screen.getByRole("link", { name: "Stay as ann@test.com" })).toHaveAttribute(
      "href",
      "/entities",
    );
    await userEvent.click(screen.getByRole("button", { name: "Sign in as bee@test.com" }));
    expect(switchAccount).toHaveBeenCalledWith("key-1");
    expect(screen.getByRole("button", { name: SWITCH_COPY.leaving })).toBeDisabled();
  });

  it("says a lapsed choice has run out, in accounts-api's words, and offers the entity list", async () => {
    fetchMock.mockResolvedValue(
      json({ message: "That link has run out. Open the email's button again." }, 404),
    );
    render(<SwitchScreen choice="old" />);

    expect(await screen.findByRole("alert")).toHaveTextContent("That link has run out.");
    expect(screen.getByRole("link", { name: SWITCH_COPY.toEntities })).toHaveAttribute(
      "href",
      "/entities",
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("asks nothing without a choice", () => {
    render(<SwitchScreen choice="" />);
    expect(screen.getByRole("alert")).toHaveTextContent(SWITCH_COPY.gone);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
