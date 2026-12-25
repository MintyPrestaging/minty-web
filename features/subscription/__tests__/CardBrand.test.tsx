// The network mark. Visa, Mastercard, American Express and JCB are drawn with the network's own artwork
// (public/card-brands, SOURCES.md says where each came from); every other brand and every wallet
// keeps the fallback, the name in its colour, in its two fits: `tile` (the mark in the middle of
// a card-shaped field) and `mark` (that field cropped away, flush right).

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";

import {
  CardBrand,
  CardBrandChip,
  SUMMARY_MARK,
} from "@/features/subscription/components/CardBrand";

// onboarding's copy sits beside this repo only on a developer's machine: CI checks out minty-web
// alone, so the two comparisons with it run locally and are reported as skipped there.
const ONBOARDING = join(process.cwd(), "..", "minty-onboarding-web");
const withOnboarding = existsSync(join(ONBOARDING, "components", "CardBrand.tsx"));

const svgOf = (ui: ReactElement) => render(ui).container.querySelector("svg")!;
const imgsOf = (ui: ReactElement) =>
  Array.from(render(ui).container.querySelectorAll("img")).map((i) => ({
    src: i.getAttribute("src"),
    alt: i.getAttribute("alt"),
    mark: i.getAttribute("data-mark"),
  }));

describe("CardBrand: the networks' own artwork", () => {
  it.each([
    ["visa", "visa.svg", "visa-dark.svg"],
    ["Visa", "visa.svg", "visa-dark.svg"],
    ["mastercard", "mastercard.svg", null],
    ["master_card", "mastercard.svg", null],
    ["amex", "amex.svg", null],
    ["american_express", "amex.svg", null],
    ["jcb", "jcb.gif", null],
    ["unionpay", "unionpay.png", null],
    ["union_pay", "unionpay.png", null],
    ["discover", "discover.jpg", null],
    ["diners", "diners.jpg", null],
    ["diners_club", "diners.jpg", null],
    ["american-express", "amex.svg", null],
  ])("%s draws /card-brands/%s, unaltered, as a picture", (brand, light, dark) => {
    const imgs = imgsOf(<CardBrand brand={brand} />);
    expect(imgs[0]).toEqual({ src: `/card-brands/${light}`, alt: "", mark: "light" });
    // a dark-background file only where the network gave one
    if (dark) expect(imgs[1]).toEqual({ src: `/card-brands/${dark}`, alt: "", mark: "dark" });
    expect(imgs).toHaveLength(dark ? 2 : 1);
    expect(render(<CardBrand brand={brand} />).container.querySelector("svg")).toBeNull();
  });

  it("keeps a light-only network's chip white in Dark; the others follow the theme", () => {
    const chip = (brand: string) =>
      render(<CardBrandChip card={{ brand, brand_label: null }} />).container.firstElementChild!;
    expect(chip("amex")).toHaveAttribute("data-chip", "theme");
    expect(chip("jcb")).toHaveAttribute("data-chip", "white");
    expect(chip("visa")).toHaveAttribute("data-chip", "theme");
    expect(chip("mastercard")).toHaveAttribute("data-chip", "theme");
    expect(chip("discover")).toHaveAttribute("data-chip", "white");
    expect(chip("unionpay")).toHaveAttribute("data-chip", "theme");
    expect(chip("cartes_bancaires")).toHaveAttribute("data-chip", "theme");
  });

  const here = join(process.cwd(), "public", "card-brands");
  const hash = (p: string) => createHash("sha256").update(readFileSync(p)).digest("hex");

  it("every file it names is in public/card-brands, noted with its hash in SOURCES.md", () => {
    const files = readdirSync(here).sort();
    for (const f of [
      "visa.svg",
      "visa-dark.svg",
      "mastercard.svg",
      "amex.svg",
      "jcb.gif",
      "unionpay.png",
      "discover.jpg",
      "diners.jpg",
    ]) {
      expect(files).toContain(f);
      // and each is noted, with its hash, where it came from
      expect(readFileSync(join(here, "SOURCES.md"), "utf8")).toContain(hash(join(here, f)));
    }
  });

  it.skipIf(!withOnboarding)("public/card-brands is the same bytes as onboarding's copy", () => {
    const there = join(ONBOARDING, "public", "card-brands");
    const files = readdirSync(here).sort();
    expect(readdirSync(there).sort()).toEqual(files);
    for (const f of files) expect(hash(join(there, f)), f).toBe(hash(join(here, f)));
  });

  it.skipIf(!withOnboarding)("the component is the same logic as onboarding's", () => {
    // the artwork table must match word for word, so a card looks the same in both apps
    const table = (p: string) => {
      const src = readFileSync(p, "utf8");
      const start = src.indexOf("const OFFICIAL");
      return src.slice(start, src.indexOf("};", start));
    };
    expect(table(join(process.cwd(), "features/subscription/components/CardBrand.tsx"))).toBe(
      table(join(ONBOARDING, "components", "CardBrand.tsx")),
    );
  });
});

describe("CardBrand: the fallback", () => {
  it("draws on the card-shaped field by default, as onboarding does", () => {
    const svg = svgOf(<CardBrand brand="cartes_bancaires" />);
    expect(svg).toHaveAttribute("viewBox", "0 0 46 30");
    expect(svg).not.toHaveAttribute("preserveAspectRatio");
    expect(svg).not.toHaveAttribute("width");
  });

  it("crops a wordmark to its own width and its capitals' height", () => {
    // APPLE PAY's nine letters are capped at 38 units, centred on x=23.
    const svg = svgOf(<CardBrand brand="paypal" label="Apple Pay" fit="mark" />);
    const [x, y, w, h] = svg.getAttribute("viewBox")!.split(" ").map(Number);
    expect(x).toBeCloseTo(23 - 38 / 2);
    expect(w).toBe(38);
    expect([y, h]).toEqual([10, 10.5]);
    expect(svg).toHaveAttribute("preserveAspectRatio", "xMaxYMid meet");
    expect(svg.querySelector("text")).toHaveAttribute("textLength", String(w));
    // The crop's own size is the svg's intrinsic ratio, which `h-auto` sizes it by.
    expect(Number(svg.getAttribute("width"))).toBe(w);
    expect(Number(svg.getAttribute("height"))).toBe(h);
  });

  it("never crops narrower than a four-letter mark, so a short one is not drawn huge", () => {
    // CB is 14 units wide; cropped to itself it would stand as tall as the chip.
    const cb = svgOf(<CardBrand brand="cartes_bancaires" fit="mark" />);
    const [x, , w] = cb.getAttribute("viewBox")!.split(" ").map(Number);
    expect(w).toBeCloseTo(24.8);
    expect(x + w).toBeCloseTo(23 + 14 / 2); // flush right: the crop ends where CB does
  });

  it("brands with no artwork keep their name in colour", () => {
    for (const [brand, text] of [
      ["cartes_bancaires", "CB"],
      ["eftpos_au", "EFTPOS"],
    ]) {
      expect(svgOf(<CardBrand brand={brand} />).querySelector("text")).toHaveTextContent(text);
    }
  });

  it("an unknown brand or a wallet still gets a readable mark from its label", () => {
    const { container } = render(
      <CardBrand brand="link" label="Link" fit="mark" className={SUMMARY_MARK} />,
    );
    expect(container.querySelector("text")).toHaveTextContent("LINK");
    expect(container.firstElementChild).toHaveAttribute("data-brand", "link");
    const wallet = render(<CardBrand brand={null} label="Apple Pay" />).container;
    expect(wallet.querySelector("text")).toHaveTextContent("APPLE PAY");
    expect(wallet.querySelector("img")).toBeNull();
  });
});
