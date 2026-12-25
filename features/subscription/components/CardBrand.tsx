/**
 * The network mark on a saved card — the thing beside "Visa ending in 4121" in every list and
 * summary.
 *
 * THE NETWORKS' OWN ARTWORK (returned 2026-12-21): Visa, Mastercard, American Express, JCB,
 * UnionPay, Discover and Diners Club are drawn from each network's official file in
 * `public/card-brands`, unaltered - never recoloured, cropped or redrawn; `SOURCES.md` beside
 * them says where each came from and what its rules are (UnionPay's PNG is converted from
 * its own vector file, nothing cropped or recoloured - the user, 2026-12-25). A file is placed as a picture
 * (`<img>`), the way the networks ask for it, so it is drawn exactly as supplied. An artwork that
 * reads on dark is drawn on the dark chip in Dark; one that needs a white ground keeps a white
 * chip.
 *
 * THE FALLBACK for everything else: the network's NAME in its own colour. Stripe returns brands
 * we have no artwork for (`cartes_bancaires`, `eftpos_au`, and whatever ships next), and a
 * wallet (Link, Apple Pay) is no card network at all. Every one of those gets a readable mark
 * from the label the server already derived, rather than a blank space where the other rows
 * have one.
 *
 * Kept in step with onboarding's `components/CardBrand.tsx` deliberately: the same artwork table
 * (a test compares the two), the same files, the same fallback, dressed in Tailwind here and in
 * `globals.css` there. A card must look the same in both.
 */

import type { ReactNode } from "react";

/* The networks drawn from their own artwork (`public/card-brands/SOURCES.md`). `dark` is the file
   for a dark background - the same file where one mark serves both (Mastercard's symbol; Amex's
   Blue Box, its white inside the box only; UnionPay's transparent mark - the user, 2026-12-25); absent where the artwork
   needs a white ground (JCB's GIF and its white edge; the Discover and Diners JPGs, white behind the mark), so the
   chip stays white in Dark. Keyed by the normalised brand id. */
const OFFICIAL: Record<string, { light: string; dark?: string }> = {
  visa: { light: "visa.svg", dark: "visa-dark.svg" },
  mastercard: { light: "mastercard.svg", dark: "mastercard.svg" },
  master_card: { light: "mastercard.svg", dark: "mastercard.svg" },
  amex: { light: "amex.svg", dark: "amex.svg" },
  american_express: { light: "amex.svg", dark: "amex.svg" },
  jcb: { light: "jcb.gif" },
  unionpay: { light: "unionpay.png", dark: "unionpay.png" },
  union_pay: { light: "unionpay.png", dark: "unionpay.png" },
  discover: { light: "discover.jpg" },
  diners: { light: "diners.jpg" },
  diners_club: { light: "diners.jpg" },
};

/* Stripe's brand id in any casing or separator, as the tables are keyed. */
const brandKey = (brand: string | null | undefined) =>
  (brand || "").toLowerCase().replace(/[\s-]/g, "_");

/* Each network's own colour, used for the fallback's wordmark. Anything absent falls through to
   the neutral ink below — grey is a fine answer for a brand we cannot name a colour for, and
   inventing one would be a guess presented as a fact. */
const BRAND_INK: Record<string, string> = {
  eftpos_au: "#0F7A6E",
  cartes_bancaires: "#153E7B",
};

/* Long names in a short box. The wordmark is what identifies the card, so it is shortened
   rather than shrunk to illegibility or clipped. */
const SHORT: Record<string, string> = {
  cartes_bancaires: "CB",
  eftpos_au: "EFTPOS",
};

/**
 * The summaries' logo slot (05·A, 07-D here; onboarding's 01-C uses the same), for
 * `fit="mark"`: 74 wide and as tall as the mark, never over 42.
 */
export const SUMMARY_MARK = "w-[74px]";

/* The field every fallback mark is drawn on: a card's proportions, the mark in its middle. */
const TILE = { viewBox: "0 0 46 30", className: "h-full w-full" };
/* A wordmark's capitals, y 10-20.5 (in Inter and in the system fallback). */
const CAPS = { y: 10, h: 10.5 };
/* The narrowest wordmark crop: a four-letter one's. A two-letter mark ("CB") cropped to itself
   would be drawn as tall as the chip. */
const MIN_CROP = 4 * 6.2;

/* A cropped mark's own width and height go on the <svg> too: they are its intrinsic ratio,
   which `h-auto` sizes it by - as wide as its slot, as tall as the mark, at most 42px. */
function cropped(x: number, y: number, w: number, h: number) {
  return {
    viewBox: `${x} ${y} ${w} ${h}`,
    width: w,
    height: h,
    preserveAspectRatio: "xMaxYMid meet",
    className: "block h-auto max-h-[42px] w-full",
  };
}

/**
 * `.pm-brand` - the mark in a fixed chip: how EVERY saved card is drawn (the user, 2026-11-25) -
 * the Billing Accounts sheet's rows, the billing page's Payment Methods and the summaries'
 * payment method (05·A, 07-D). A fixed size, so the labels beside it line up down a list; empty
 * when there is no card to mark. The chip follows the theme, except under a network's artwork
 * that is for light backgrounds only: that one stays white in Dark (`data-chip="white"`).
 */
export function CardBrandChip({
  card,
}: {
  card: { brand: string | null; brand_label: string | null } | null;
}) {
  const art = card ? OFFICIAL[brandKey(card.brand)] : undefined;
  const white = Boolean(art && !art.dark);
  return (
    <span
      aria-hidden="true"
      data-card-chip
      data-chip={white ? "white" : "theme"}
      className={`inline-flex h-9 w-14 flex-none items-center justify-center rounded-[7px] border border-border-subtle ${
        white ? "bg-[#ffffff]" : "bg-surface-card"
      }`}
    >
      {card && (
        <CardBrand
          brand={card.brand}
          label={card.brand_label}
          className={art ? "h-[34px] w-[54px]" : "h-[30px] w-[46px]"}
        />
      )}
    </span>
  );
}

export function CardBrand({
  brand,
  label,
  className = "h-[30px] w-[46px]",
  fit = "tile",
}: {
  /** Stripe's brand id (`visa`, `american_express`, …). Any casing or separator. */
  brand?: string | null;
  /** The server's display name ("Visa", "Apple Pay"), used when the brand id is unknown. */
  label?: string | null;
  /** Where the mark is DRESSED — the chip's inside, or a summary's slot. */
  className?: string;
  /**
   * For the fallback only. `tile` (the default): the mark in the middle of a card-shaped field,
   * as a list row draws it. `mark`: that field cropped away, so the mark fills the width, flush
   * right (`SUMMARY_MARK`). A network's artwork is never cropped: it fills its box as supplied.
   */
  fit?: "tile" | "mark";
}) {
  const key = brandKey(brand);
  const name = label || (brand ? brand.replace(/_/g, " ") : "Card");
  const mark = fit === "mark";

  // Decoration beside a row that already says "Visa ending in 4121" in words. Announcing the
  // brand a second time is noise in a screen reader, so the mark is hidden from the
  // accessibility tree rather than labelled.
  // INLINE-BLOCK, always. A bare <span> is inline, so the width and height the caller passes
  // are ignored and what is inside resolves against whatever contains it.
  const shell = (children: ReactNode) => (
    <span
      className={`inline-block ${className}`}
      aria-hidden="true"
      title={name}
      data-brand={key || "unknown"}
    >
      {children}
    </span>
  );

  const art = OFFICIAL[key];
  if (art) {
    // Two files only where they differ: the light one hides in Dark and the dark one shows.
    const swap = art.dark !== undefined && art.dark !== art.light;
    return shell(
      <>
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, local SVG drawn exactly as the network supplied it */}
        <img
          src={`/card-brands/${art.light}`}
          alt=""
          draggable={false}
          data-mark="light"
          className={`block h-full w-full object-contain ${swap ? "in-data-[theme=dark]:hidden" : ""}`}
        />
        {swap && (
          // eslint-disable-next-line @next/next/no-img-element -- as above
          <img
            src={`/card-brands/${art.dark}`}
            alt=""
            draggable={false}
            data-mark="dark"
            className="hidden h-full w-full object-contain in-data-[theme=dark]:block"
          />
        )}
      </>,
    );
  }

  const ink = BRAND_INK[key] || "#4A4D4B";
  const text = SHORT[key] || name.toUpperCase();
  // Shrinks to fit rather than overflowing — `textLength` with `spacingAndGlyphs` is the only
  // way to hold an unknown-length wordmark inside a fixed box without measuring text in
  // JavaScript.
  const length = Math.min(38, Math.max(14, text.length * 6.2));
  // Cropped to the wordmark, flush right; visible overflow keeps an italic's slant.
  const crop = Math.max(length, MIN_CROP);
  const frame = mark
    ? { ...cropped(23 + length / 2 - crop, CAPS.y, crop, CAPS.h), overflow: "visible" }
    : TILE;

  return shell(
    <svg {...frame} role="presentation">
      <text
        x="23"
        y="15"
        textAnchor="middle"
        dominantBaseline="central"
        fill={ink}
        textLength={length}
        lengthAdjust="spacingAndGlyphs"
        fontSize="11"
        fontWeight="800"
        letterSpacing="0.02em"
        fontFamily="Inter, system-ui, sans-serif"
      >
        {text}
      </text>
    </svg>,
  );
}
