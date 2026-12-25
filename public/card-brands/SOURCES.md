# Card-network marks

Each network's own artwork, **unaltered**: copied byte for byte from the network's download,
never edited, recoloured, cropped or redrawn - except `unionpay.png`, converted from UnionPay's
own vector file (see its row) (`.gitattributes` keeps git from changing their line
endings). `components/CardBrand.tsx` (onboarding) and
`features/subscription/components/CardBrand.tsx` (minty-web) draw them, each as an `<img>`; the
two apps hold the same files (a test compares them). A network not listed here is drawn as its
name in its colour (the fallback) until its official file is added.

Dark: a network whose artwork reads on dark (its own dark file, or one mark for both) is drawn on
the dark chip; one whose artwork needs a white ground keeps a white chip (JCB).

| File | Network | From | sha256 |
|---|---|---|---|
| `visa.svg` | Visa, light | Visa brand pack (`main-logo-pack-284.zip`, "Visa Brand Mark Blue.svg"), downloaded 2026-12-25 | `eff70aaab94e01d4b1ae2271d2056078686667eb834e3efcdd7b10cc20350523` |
| `visa-dark.svg` | Visa, dark | the same pack, "Brand Mark White.svg" (= `..._Visa_BrandMark_Uncropped_White_RGB.svg`) | `e55eb945e3ef13a94cc4e0e5902b8e12743f8c8198ec7b974007acf7083eb0cf` |
| `mastercard.svg` | Mastercard, light and dark | Mastercard Brand Center `mc_symbol_SVG.zip`, `Artwork/ma_symbol.svg`, downloaded 2026-12-25 | `05df092590d7d56dd1531f25c8830ba2507d3d3aa2d19ad1649a59ce5a1a16f8` |
| `amex.svg` | American Express, light and dark | American Express Digital Supplies `WEBLOGO1.zip`, `AXP_BlueBoxLogo_Alternate_SMALLscale_RGB_DIGITAL_80x80.svg` (the Blue Box made for small digital sizes), downloaded 2026-12-25 | `306a01aaa4b8d965539f1e5260644976be3089d3a3163c86549769d5c8732b44` |
| `jcb.gif` | JCB, light (white chip in Dark) | JCB Emblem Download (global.jcb/en/about-us/brand-concept/agreement/, after its agreement), `pic_logo_02.gif`, 86 x 67 px, downloaded 2026-12-25 | `114d02476cb45ff1e64e4eb5e699f5e4ee4e21fec197e7c344698953d901bd42` |
| `unionpay.png` | UnionPay, light and dark | **Converted, not as supplied** (the user, 2026-12-25): rendered from UnionPay's own vector file `30-11-22_09_12_18-05-22_03_06_Unionpay_color_CMYK.ai` (discoversignage.com, downloaded 2026-12-25; sha256 `9fb714844feed9f5c1fc382a6aeb18f8364200f0bea4605bf987d58f981baf1f`) by pdf.js 4.10.38 to a 600 x 429 PNG with its transparent background kept - nothing cropped or recoloured; its print (CMYK) colours turned to screen colours by pdf.js | `9e0129bfeb8a4d9915c6bc4317217bda1162aa493b82aed6bd54f8a971aa677f` |
| `discover.jpg` | Discover, light (white chip in Dark) | discoversignage.com/free-signage-logos (Discover Global Network), Discover Acceptance Mark full colour horizontal, `DGN_AcceptanceMark_FC_Hrz_CMYK10.jpg` (954 x 610), downloaded 2026-12-25 | `5786e6e4820d1fb4a5ad914dd3687a992e412d5d32b2ed35e1feeb2d52528da0` |
| `diners.jpg` | Diners Club, light (white chip in Dark) | discoversignage.com/free-signage-logos, Diners Club International Acceptance Mark (colour), `diner_acceptance_eps.jpg` (130 x 95 - the size the site serves), downloaded 2026-12-25 | `65f440d2ca7b006fd420d9046361da0092b0a53a1ed33b8069b6e91a07c1b3f5` |

## The rules we have, and what is open

The chip is 56 x 36 px; a network's artwork fills its inside, 54 x 34, keeping its proportions.

- **Mastercard** - the pack's quick-reference guide (`mc_symbol_web-artwork_qrg_210112.pdf`):
  the Mastercard Symbol (circles without the wordmark) is the mark for websites; the same
  `mc_symbol.svg` is shown on light and dark backgrounds; place the SVG with
  `<img src="mc_symbol.svg" alt="" width="50">`. Its smallest supplied size is 45 x 37 px.
  The minimum size and clear-space rules are on brand.mastercard.com (not read: the site
  refuses automated requests). Drawn at about 48 x 34 px.
- **Visa** - the files are Visa's "Uncropped" brand mark (its clear space inside the file); no
  usage guide came with the pack. Blue on light, white on dark. Drawn at about 54 x 26 px.
- **American Express** - "Digital POP Guide" (April 2024, in `WEBLOGO1.zip`): resize as needed,
  "do not modify the image in any other way"; logos are "default coded as 50px in height
  (including spacing) but can scale up", never over 280 px high; width and height scale
  together. The file carries its spacing (the box is 50 of its 80 units). Its white fills only
  the inside of the box, behind the letters; around it the file is transparent, so on the dark
  chip it shows as the blue box with white letters - drawn there in Dark (the user, 2026-12-25). **Open:** the chip draws it 34 px high, under the
  guide's 50 px default.
- **JCB** - the agreement page: for display by merchants that accept JCB cards; "must not be
  smaller than width 37 pixels"; keep the relative dimensions; "Do not remove the white edge of
  the emblem or change its height/width ratio design, color, text"; not inside headings or
  sentences. Offered as GIF only (134 x 104, 86 x 67, 45 x 35); the 86 x 67 is drawn at about
  44 x 34, so it stays above 37 px wide and sharp on high-density screens. The white edge needs a
  white ground: on the dark chip the GIF's hard-edged white outline shows stair-stepped, so in
  Dark it stays on a white chip (the user, 2026-12-25).
- **UnionPay** - the one file not used as supplied: its JPG has white around the slanted cards, so
  its vector file was converted to a transparent PNG (above) and it sits on the dark chip in
  Dark. The network supplied no SVG or transparent PNG.
- **Discover, Diners Club** - JPGs, white behind the mark, so in Dark they stay on a white chip. discoversignage.com states no size, clear-space or background rules (its terms:
  discovernetwork.com/terms-of-use). No SVG was offered for any of the three.
- **Fallback** (name in colour): every other brand Stripe returns (`cartes_bancaires`,
  `eftpos_au`, ...) and wallets (Link, Apple Pay) - not card networks, no acceptance mark.
- Not used: combined marks (Amex + JCB, the 2- and 4-card checkout strips) - one network's card
  shows only that network's mark, and cutting one out would alter the artwork; American Express's
  earlier Blue Box (`ECA31.zip`) and its regular-scale Alternate, superseded here by the
  small-scale file; Maestro (Stripe reports Maestro cards as `mastercard`); a Diners SVG/PNG from a
  third-party logo site (not the network's); a screenshot of Discover's black mark; the black /
  reversed / one-colour print versions (Diners on a black box, Discover 1C, UnionPay black); the UnionPay
  colour JPG (white corners); the Discover and Diners `.ai` (Discover's has white behind it, Diners' is a
  page with the mark small on it); two Diners downloads that were error pages; JCB's
  CMYK JPEG (its web GIF is used); a 2007 mono emblem TIFF.
