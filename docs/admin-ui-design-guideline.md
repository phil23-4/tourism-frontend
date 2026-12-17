# Visit Zimbabwe Admin — UI design guideline

> **Status:** Canonical visual reference for the Admin application.
>
> **Derived from:** the public frontend at commit `b92c4da` (16 December 2026),
> principally `apps/web/styles/global.css`, `apps/web/tailwind.config.js`,
> `packages/config/tailwind-preset.js`, `packages/ui/Brand.js` and the redesigned
> components.
>
> **Use with:** [the redesign notes](redesign/README.md) for the public-site
> context. This document adds the application patterns the public site does not
> need: an app shell, tables, filters, moderation queues, dashboards and dense
> forms.

The Admin application is a separate product surface, implemented as its own app
and deployment in this repository (`apps/admin`) rather than as routes inside
the public site. It is still Visit Zimbabwe. It must look and feel like the
same brand. It
should not copy the marketing page compositions, and it should not invent a
second visual language.

The palette, typography, shapes, motion and core control styles come from the
public site. The app shell, tables, KPIs, command palette, data visualization,
uploads, rich-text previews and reporting controls are Admin extensions built
from those same tokens. Section 8 specifies the Admin implementation of each
component; where it adapts a public marketing primitive (for example toast
placement, panel padding or avatar fallback), the Admin rule in this guide
wins.

**Visual reference:** [home](redesign/home-desktop.jpg) ·
[home mobile](redesign/home-mobile.jpg) ·
[attractions](redesign/attractions-desktop.jpg) ·
[tour detail](redesign/tour-detail-desktop.jpg) ·
[sign in](redesign/login-desktop.jpg) ·
[contact](redesign/contact-desktop.jpg) ·
[404](redesign/not-found-desktop.jpg).

**Contents:** [Design direction](#1-design-direction) ·
[Colour](#2-colour) ·
[Typography](#3-typography) ·
[Layout and spacing](#4-layout-and-spacing) ·
[Shape, depth and layering](#5-shape-depth-and-layering) ·
[Motion](#6-motion) ·
[Icons, brand and imagery](#7-iconography-brand-and-imagery) ·
[Components](#8-components) ·
[Admin shell and page patterns](#9-admin-shell-and-page-patterns) ·
[Accessibility](#10-accessibility) ·
[Content and tone](#11-content-and-tone) ·
[Implementation](#12-implementation-notes) ·
[QA checklist](#13-qa-checklist)

---

## 1. Design direction

The public site is a light editorial canvas: warm off-whites, near-black ink, one
moss-green accent, Instrument Sans and generous photography. The Admin
application inherits that palette and geometry, with a warmer working canvas and
smaller headings so operational data stays in charge.

### Principles

- **Operational, not promotional.** The work is bookings, reviews, content and
  people. Data comes first; photography and hero composition do not.
- **Ink leads; green means progress.** Black is the primary action colour.
  Green is reserved for availability, confirmations, successful payments and
  positive state transitions.
- **Warm and quiet.** Use paper-warm surfaces, white panels, thin warm borders
  and almost no shadow. Depth is reserved for things that actually float.
- **Pill controls, rounded surfaces.** Buttons, chips and status markers are
  pills; inputs are 12px rounded rectangles. Cards, panels, sheets and dialogs
  use the radii in [section 5](#5-shape-depth-and-layering).
- **Clarity over ornament.** No decorative gradients, no glassmorphism over
  app surfaces, no icon-only navigation where a label fits, no large display
  type in a task view.
- **Accessible by default.** Labels persist, focus is visible, status is never
  communicated by colour alone, and the keyboard can do everything the pointer
  can do.

### Public site → Admin application

| Public site pattern | Admin application |
| --- | --- |
| White canvas with warm section bands | Warm canvas with white panels |
| Photo-led hero with display type | Page header with a single H1 and clear actions |
| Top navigation | Persistent sidebar plus top bar |
| Long editorial sections | Task-focused panels, tables, filters and forms |
| Accent for the booking flow | Accent for positive operational transitions |
| Large editorial photography | Photography only for sign-in, review evidence and record thumbnails |
| Marketing copy | Direct, action-oriented operational copy |

### Deliberately not in the system

- No dark mode. The Admin app is light-only and sets `color-scheme: light`.
- No blue, purple or orange brand colours. System feedback uses neutral, green,
  amber and brick red only.
- No decorative gradients. Gradients appear only as scrims over photography.
- No frosted glass behind app panels. The glass treatment is for controls that
  sit on top of a photograph.
- No cards with drop shadows. Borders and surface differences do the work.
- No serif, mono or secondary display font.
- No yellow CTA, grey scale, `dark:` utility or `primary`/`secondary` colour
  scale from the pre-redesign site.

---

## 2. Colour

All UI colour is flat and purposeful. Use the semantic tokens in this section;
do not sample new hex values from a screenshot or copy a one-off hex out of an
old component.

### 2.1 Ink, paper and accent

| Token | Value | Use |
| --- | --- | --- |
| `ink` | `#151515` | Headings, primary buttons, active navigation, selected pills, dark panels |
| `ink-soft` | `#454545` | Body copy, form labels, secondary UI text |
| `ink-muted` | `#707070` | Eyebrows, metadata, helper copy, table headers, inactive icons |
| `paper` | `#ffffff` | Cards, panels, inputs, sidebar, top bar, light canvas |
| `paper-warm` | `#f7f6f2` | Admin app canvas, public warm sections, footer, table headers |
| `paper-sand` | `#eee8dc` | Large editorial callouts, invitations, newsletter panels |
| `accent` | `#0e7a44` | Booking/availability emphasis, successful state transitions, checked controls |
| `accent-dark` | `#0a5c34` | Accent hover and text on `accent-soft` |
| `accent-soft` | `#e9f3ec` | Success badges, success messages, available calendar dates |

> The public CSS custom property currently spells `--ink-soft` as `#444444`,
> while Tailwind and the prose styles use `#454545`. Treat `#454545` as the
> canonical value for new work.

### 2.2 Supporting surfaces

These are the quiet neutrals that separate content without adding another
border or shadow.

| Token | Value | Use |
| --- | --- | --- |
| `surface-muted` | `#f3f1eb` | Icon discs, soft backgrounds, skeleton blocks, controls on white |
| `surface-raised` | `#fbfaf8` | Inset panels, option rows, table row hover, quiet empty areas |
| `surface-hover` | `#f5f3ee` | Hover state for menu, dropdown and command-palette rows |
| `surface-soft` | `#f1efe9` | Secondary soft button surface |
| `surface-soft-hover` | `#e8e5dd` | Hover for the soft button |
| `surface-white-hover` | `#f4f2ed` | Hover for a white button or control on a dark surface |
| `surface-media` | `#efede6` | Image placeholders and image skeletons |
| `surface-pressed` | `#eeeae2` | Stronger skeleton bars and pressed/selected fills |

Use `surface-muted` for denser inset fills and `surface-raised` for quiet
near-white wells. Do not introduce more near-white greys.

### 2.3 Lines and borders

| Token | Value | Use |
| --- | --- | --- |
| `line` | `#e9e6e0` | General dividers, prose rules, nested separators |
| `line-soft` | `#ebe8e1` | Card, panel, table, menu, top-bar and sidebar borders |
| `line-control` | `#e3dfd7` | Outlines of chips, icon buttons, search controls and other secondary controls |
| `line-strong` | `#dcd8d0` | Outlined button borders, dashed empty-state outlines, nested separators, stronger control hover |
| `field-border` | `#8f8a80` | **Admin form fields and choice controls.** Darkened from the public outline to meet 3:1 non-text contrast |

The last token is an intentional accessibility correction for the Admin app.
The public site's `#e3dfd7` outline is only 1.33:1 against white; it works with
labels and a strong focus ring, but it is too faint for dense data entry.
Keep `line-control` for decorative and secondary control outlines.

### 2.4 Semantic feedback

The system has no separate success colour: use the accent family. Warning and
danger are brick/amber tones, never generic Tailwind red or yellow.

| Token | Value | Use |
| --- | --- | --- |
| `warning` | `#8a4b12` | Warning text and icons |
| `warning-soft` | `#fdf3e7` | Warning badge and banner background |
| `danger` | `#8f2d1e` | Error text, destructive buttons, failed states |
| `danger-hover` | `#7a2619` | Hover for solid destructive buttons |
| `danger-soft` | `#fdf0ed` | Danger status badges |
| `danger-panel` | `#fdf5f3` | Error alert and error panel background |
| `danger-border` | `#f0d6d1` | Error panel border |
| `danger-border-strong` | `#e3bdb5` | Destructive secondary button border |
| `success` | use `accent` / `accent-dark` | Success text, icons and actions |
| `success-soft` | use `accent-soft` | Success background |
| `info` | use `surface-muted` with `ink-soft` | Neutral informational messages |

### 2.5 Status mapping

Badges are informative, not decorative. Keep the mapping consistent across
bookings, payments, reviews and content.

| Meaning | Background | Text | Examples |
| --- | --- | --- | --- |
| Positive / complete | `accent-soft` | `accent-dark` | Paid, Confirmed, Published, Active, Approved |
| Needs attention | `warning-soft` | `warning` | Pending, Processing, Requires action, Hold expiring |
| Critical / stopped | `danger-soft` | `danger` | Failed, Cancelled, No-show, Suspended, Rejected |
| Neutral / inactive | `surface-muted` | `ink` | Draft, Archived, Completed, Refunded, Unpaid |

Status labels are written in sentence case in the data and uppercased with CSS
in the badge. Do not type status labels in capitals.

The public default/unpaid badge uses `ink-muted` on `surface-muted` (4.38:1).
Admin uses `ink` on `surface-muted` instead so small badge text stays AA
compliant.

### 2.6 Contrast and colour rules

Use these measured combinations. Ratios are approximate WCAG 2.x contrast
values.

| Foreground / background | Ratio | Use |
| --- | --- | --- |
| White / `ink` | 18.3:1 | Primary buttons, dark panels |
| White / `accent` | 5.4:1 | Accent buttons |
| White / `accent-dark` | 8.1:1 | Hover and small accent surfaces |
| White / `danger` | 8.2:1 | Destructive buttons |
| `ink-soft` / white | 9.6:1 | Body copy |
| `ink-muted` / white | 4.95:1 | Metadata and helper copy |
| `ink-muted` / `paper-warm` | 4.58:1 | Eyebrows and table headers on the warm canvas |
| `ink-soft` / `surface-muted` | 8.49:1 | Copy inside muted panels |
| `accent-dark` / `accent-soft` | 7.13:1 | Success badges and messages |
| `warning` / `warning-soft` | 6.19:1 | Warning badges |
| `danger` / `danger-panel` | 7.62:1 | Error panels |
| `field-border` / white | 3.43:1 | Form field boundary |
| `ink-muted` / `surface-muted` | **4.38:1 — fail** | Do not use muted text on muted surfaces |
| Public `#9b968c` placeholder / white | **2.94:1 — fail** | Use `ink-muted` for placeholders in Admin |

- Body copy is never lighter than `ink-soft`. `ink-muted` is for metadata,
  helper text and non-essential labels.
- Do not place `ink-muted` on `surface-muted`, `surface-soft` or darker
  surfaces for normal-sized text. Use `ink-soft`.
- Text over photography sits on a dark scrim. White at 70% opacity is the
  faintest secondary text allowed over an image; do not use white/50 for
  essential copy.
- On ink panels, use white for primary text, white/70 for supporting copy and
  white/50 only for non-essential micro labels. Never use white/40 for text.
  Dialog and drawer scrims are black/40; the command palette uses black/30.
  The public hero scrim is black/55 → black/20 → black/65. Glass controls use
  white/20 fill, white/25 border and a 12px blur, over photography only.
- Accent text on white is reserved for success messaging and small positive
  indicators. Never use green for ordinary links or headings.
- Colour alone never carries meaning: pair it with a label, icon or pattern.
- Text selection is ink with white text. Keep the global selection treatment
  rather than overriding it per component.

### 2.7 Legacy colour names to ignore

The shared preset still carries pre-redesign scales: `primary`, `secondary`,
`green`, `yellow`, `glass`, `dark`, plus a generic `gray` scale. They are not
part of this design system. Do not use them in the Admin app. Likewise, do not
use default Tailwind `blue`, `indigo`, `red-600` or `yellow-300` for UI.

---

## 3. Typography

### 3.1 Typeface and loading

- **Family:** Instrument Sans, variable weight 400–700.
- **Assets:** `public/fonts/instrument-sans-latin.woff2` (29 KB) and
  `public/fonts/instrument-sans-latin-ext.woff2` (11 KB). Copy both files.
- **Fallback stack:** Tailwind's default sans stack after the family.
- **Loading:** use `font-display: swap`, the existing latin and latin-ext
  `@font-face` declarations and their unicode ranges. Preload the latin file in
  the document head.
- **Features:** `font-feature-settings: 'ss01', 'ss03', 'ss12', 'ss09', 'kern';`
  with `text-rendering: optimizeLegibility` on `body`.
- The design uses normal style only. Do not rely on italics; use weight and
  colour for emphasis.

### 3.2 Type scale

| Role | Recipe | Size / line height | Weight and tracking | Where |
| --- | --- | --- | --- | --- |
| Display | `.display` | `clamp(2.9rem, 7vw, 6rem)` / 0.94 | 600, −0.045em | Public photo heroes (homepage, Meet in Zimbabwe) |
| Display small | `.display-sm` | `clamp(2.25rem, 4.2vw, 3.6rem)` / 0.98 | 600, −0.04em | Public page/section titles; Admin 403/404/500 state screens only |
| Page title | `.title-lg` | 1.875rem → 2.75rem, tight line height | 600, −0.03em | **Admin `h1`** |
| Panel title | `text-xl sm:text-2xl` | 1.25rem → 1.5rem / 1.33–1.4 | 600, −0.02em | Panel and section headings |
| Card title | `text-[0.9375rem]` | 15px / 24px | 500, −0.01em | Card titles, table primary cell |
| Lede | `.lede` | 16px / 28px; 18px / 32px at `sm` | 400, normal | Public introductions; rarely Admin |
| Body | base | 16px / 24px | 400, normal | Public body copy |
| Admin body | `text-sm leading-[22px]` | 14px / 22px | 400, normal | Default Admin copy and table cells |
| Meta | `.meta` | 14px / 20px | 400, normal | Secondary metadata |
| Small / helper | `text-[0.8125rem]` | 13px / 18px | 400, normal | Card summaries, field help, notes |
| Label | `.label` | 13px / 18px | 500, normal | Form labels |
| Button | `.btn` | 14px / 20px; 13px small, 15px large | 500, normal | All buttons |
| Eyebrow | `.eyebrow` | 11px / 1 | 600, uppercase, 0.16em | Above page and section titles |
| Badge | badge base | 11px / 1 | 600, uppercase, 0.08em | Status pills, role labels |
| Table header | table recipe | 11px / 1.2 | 600, uppercase, 0.08em | Column labels |
| Keyboard hint | `kbd` | 10px / 1 | 500, normal | Keyboard shortcuts only |

Line heights in this table are the Admin contract. Where a public recipe
inherits its line height rather than setting it explicitly (for example
`.eyebrow`, `.label` and status badges), set the line height shown here in the
Admin component.

### 3.3 Typographic rules

- Use only 400, 500 and 600 in normal UI. The variable font includes 700, but
  700 is not needed for headings or controls.
- Headings are sentence case. Reserve uppercase for eyebrows, badges, table
  headers and small section labels.
- Negative tracking belongs on headings only. Never apply negative tracking to
  body copy; never go below −0.045em.
- Balance headings with `text-wrap: balance`; use `text-wrap: pretty` for
  paragraphs. Avoid single-word lines in display headings.
- Keep paragraph measure to roughly 60–75 characters. In Admin forms and
  detail panels, keep explanatory text under 720px wide.
- Use `font-variant-numeric: tabular-nums` for money, counts, percentages and
  numeric table columns. Do not align numeric columns without it.
- Booking references and IDs use Instrument Sans with tabular numerals and a
  small positive tracking (about `0.02em`); do not introduce a monospace font.
- Avoid underlining except for links. Do not use green headings.
- An Admin page uses exactly one `h1`. Do not use `.display` or `.display-sm`
  for operational page titles; `.display-sm` is reserved for standalone
  exception-state screens (403/404/500).

---

## 4. Layout and spacing

### 4.1 Spacing scale

The base unit is 4px. Work from the standard scale; do not invent values like
13px or 18px for layout gaps.

| Step | Value | Typical use |
| --- | --- | --- |
| 1 | 4px | Icon-to-text micro gap, nested label gap |
| 1.5 | 6px | Badge icon gap |
| 2 | 8px | Label to input, chip group gaps |
| 3 | 12px | Controls in a row, compact stack |
| 3.5 | 14px | Card title spacing |
| 4 | 16px | Form field stack, card inner gap |
| 5 | 20px | Form section gap |
| 6 | 24px | Panel padding, page header gap |
| 8 | 32px | Between panels, large panel padding |
| 10 | 40px | Page section gap, content padding |
| 12 | 48px | Public grid gaps / block spacing |
| 16–24 | 64–96px | Public editorial section rhythm |

### 4.2 Public layout reference

- `.wrap`: max-width `1400px`, gutters 20px → 32px → 48px at `sm`/`lg`.
- `.wrap-narrow`: max-width `768px`, gutters 20px → 32px.
- `.section`: vertical padding 64px → 80px → 96px.
- Fixed public header height: `72px`.
- Editorial hero images use 4:3, 16:10 and 5:4 crops with 28px radii.

These are public-site structures. In Admin, treat them only as loose
references for the sign-in screen or a full-page exception state; operational
pages use the dimensions in section 4.3.

### 4.3 Admin layout dimensions

| Element | Size |
| --- | --- |
| Working canvas | `paper-warm` |
| Sidebar | 264px, white, right border `line-soft` |
| Top bar | 72px, white, bottom border `line-soft` |
| Content max width | 1600px |
| Content padding | 20px → 32px → 40px at `lg`/`xl` |
| Page-header bottom gap | 24px mobile, 32px desktop |
| Standard form max width | 720px |
| Reading copy max width | 680px |
| Detail-page side rail | 320–360px |
| Panel padding | 24px mobile, 32px desktop |
| Grid gap | 16px, 20px or 24px |
| Table container | full width, radius 16px, border `line-soft` |
| Table row min height | 56px |

The Admin canvas is `paper-warm` and cards/panels are white. This is the main
intentional difference from the public site's white page canvas. It gives a
table-heavy interface quiet separation without adding shadows.

### 4.4 Breakpoints

| Name | Min width |
| --- | --- |
| base | 0 |
| `sm` | 640px |
| `md` | 768px |
| `lg` | 1024px |
| `xl` | 1280px |
| `2xl` | 1536px |

Use the standard breakpoints. Test Admin at **390px**, **768px**, **1024px**,
**1280px** and **1440px** wide.

- **Below 1024px:** the sidebar becomes an off-canvas sheet opened from the top
  bar. Page content is single-column; filters open in a sheet; KPI cards go
  two-up and then one-up.
- **1024px and up:** the sidebar is persistent. Tables can use the full
  content width. Detail pages may use a 2-column layout.
- **Below 768px:** tables either scroll horizontally inside their container or
  become stacked record cards. The page itself must never scroll sideways.
- Action buttons never rely on hover. Compact visual controls (small buttons,
  chips, tabs, menu rows and calendar cells) may be 36px high, but their
  effective touch target must be at least 44px. Icon buttons are 40px and
  grow to 44px on touch; the only 36px icon-button exception is a dense table
  row.
- Do not hide scrollbars where they show that more data or navigation is
  available. Use native scrollbars for tables, filter lists and sidebars;
  hidden-scrollbar treatments are only for horizontal pill/tab strips and
  public carousels.

---

## 5. Shape, depth and layering

### 5.1 Radius

| Class / value | Use |
| --- | --- |
| `rounded` — 4px | Checkboxes, keyboard hints |
| `rounded-lg` — 8px | Small utility elements only |
| `rounded-xl` — 12px | Inputs, selects, textareas, menu items |
| `rounded-2xl` — 16px | Cards, tables, menus, popovers, toasts, empty states |
| `rounded-3xl` — 24px | Panels, modals, command palette, account sections |
| `rounded-[2rem]` — 32px | Sign-in and large exception-state cards only |
| `rounded-[1.75rem]` — 28px | Editorial image frames (public only) |
| `rounded-full` | Buttons, chips, badges, icon buttons, avatars, switches, calendar day cells |

Do not add radii between these values. Buttons and status markers are always
pills; cards are never pills.

### 5.2 Borders

- Standard border weight is 1px.
- Use borders for structure and separation, not for decoration. Do not put a
  border and a shadow on the same ordinary card.
- Use dashed borders only for inline empty states, drop zones and "add new"
  placeholders.
- Focus is the exception: use a 2px ink outline with a 2px offset, or the field
  focus ring described in [section 8.3](#83-form-controls).

### 5.3 Elevation

| Token / class | Value | Use |
| --- | --- | --- |
| none | — | Every in-page card, panel and table |
| `shadow-sm` | Tailwind default | Small floating controls, empty-state icon disc, save buttons on photos |
| `shadow-soft` | `0 18px 50px -24px rgba(21, 21, 21, 0.28)` | Menus, popovers, dialogs, command palette, floating callouts |
| `shadow-float` | `0 18px 50px -24px rgba(21, 21, 21, 0.35)` | Toasts |

No coloured shadows, glows, heavy `shadow-xl` or `shadow-2xl` on content.
Drawers may use the existing large shadow because they sit over the app and
are dismissed quickly, but `shadow-soft` is preferred.

### 5.4 Layering

Use a deliberate z-index ladder. Arbitrary Tailwind values are fine as long as
they follow this order:

| Layer | z-index |
| --- | --- |
| Sticky table header / local sticky bar | 10 |
| Sidebar | 40 |
| Top bar | 50 |
| Scrim / backdrop | 100 |
| Modal or drawer | 110 |
| Menus, popovers, tooltips | 120 |
| Toast | 130 |
| Skip link / global route progress | 140 |

Do not nest modals or start a new z-index war for a table overflow menu. Move
the menu into a portal if it must escape a clipping container.

---

## 6. Motion

Motion is functional: it confirms a change of state or helps the eye follow a
layer. It is never decorative or attention-seeking.

| Interaction | Duration and easing |
| --- | --- |
| Hover / focus colour and border | 150–200ms, ease-out |
| Button press / disabled state | 150ms, ease-out |
| Popover, menu or modal enter | 200ms, ease-out |
| Popover, menu or modal exit | 150ms, ease-in |
| Drawer enter / exit | 300ms, ease-in-out |
| Image zoom on card hover | 500–700ms, ease-out |
| Toast rise | 700ms, `cubic-bezier(0.22, 1, 0.36, 1)`, from 16px below |
| Skeleton | `animate-pulse`, Tailwind default |
| Spinner | 750ms, linear, infinite |
| Global route progress | 1.1s, ease-in-out, infinite |

- Animate `opacity` and `transform` wherever possible. Do not animate layout
  dimensions or use bouncing/elastic easing.
- Every animation must have a reduced-motion path. Honour
  `prefers-reduced-motion: reduce` globally and use `MotionConfig
  reducedMotion="user"` if Framer Motion is used. Reduced motion must still
  show the final state and loading feedback.
- Do not use auto-advancing carousels, blinking notifications or parallax in
  Admin. Any countdown or live update must not rely on motion alone.
- Spinners must be accompanied by a text status and `aria-busy` where the
  control or region is loading (`Saving…`, `Loading bookings…`).

---

## 7. Iconography, brand and imagery

### Icons

- Use [Heroicons](https://heroicons.com) 24px outline for general actions.
  Solid variants are for active/selected states only (for example, a filled
  heart or bookmark).
- Sizes: 16px inside buttons and text, 18px in navigation and icon buttons,
  20px in the top bar, 24px for page or panel affordances. Keep the stroke
  weight from the source icon set; do not mix icon libraries.
- Icons inherit `currentColor`. Match the surrounding text or use `ink-muted`
  for secondary actions.
- Decorative icons are `aria-hidden`. Icon-only buttons require an accessible
  name and a visible tooltip if the icon is not universally understood.
- No emoji as interface icons.

### Brand mark

- The canonical brand is [Brand.js](../packages/ui/Brand.js): a 36px ink
  circle containing the white globe mark, followed by the "Visit Zimbabwe"
  wordmark at roughly 18px, semibold, −0.045em.
- The light variant uses a white circle, an ink mark, and white text. Use it
  on dark or photographic surfaces only.
- Never recolour the mark green, add a gradient, outline the wordmark or use
  the older full-colour logo files from `public/` in the new UI.
- In the Admin sidebar, use the standard brand at the top. If the app needs a
  more explicit identity, add a small neutral `Admin` capsule next to it
  (surface-muted background, 11px semibold uppercase, letter-spacing 0.1em).
  Do not redesign the wordmark.
- Reuse the existing favicon, apple-touch-icon and 192/512px icons rather than
  creating new ones.

### Photography

- Public photography is warm, natural and golden-hour: Zimbabwean landscapes,
  wildlife, people and places at work. It leads the public site.
- Admin uses photography only where it aids recognition or trust: the sign-in
  side panel, destination/tour thumbnails, review evidence and profile
  images. Do not use full-bleed photography behind operational content.
- Images use `object-cover`, with a media placeholder of `surface-media` while
  loading. Avoid decorative image overlays in app surfaces.
- On-photo controls use the glass treatment: white/20 fill, white/25 border,
  white text, `backdrop-blur-md`. Badges use the same treatment or a solid
  white pill. Do not use glass on ordinary app panels.
- Avatars are circular. Standard Admin sizes: 36px in the sidebar/top bar,
  40px in tables, 48px on detail pages and 64px on profile screens. Use an
  image with `object-cover`; fall back to the public `ProfileAvatar` pattern: an
  ink circle with white, semibold, uppercase initials (12px, 13px, 14px and
  18px respectively). Use `alt=""` when the name is adjacent; otherwise
  provide a meaningful name.
- For empty states, use a 56px circular icon disc on white with `shadow-sm`
  and a 24px outline icon. No large spot illustrations are part of the system.

---

## 8. Components

These specifications describe the shared primitives. Use the existing classes
in `apps/web/styles/global.css` where they fit; use the Admin layout and data-density
specs where they do not. Do not restyle a primitive just because a screen is
an Admin screen.

### 8.1 Buttons

**Base:** pill, inline-flex, centred, 8px gap, 200ms transitions, medium
weight, sentence-case label, no gradient, no uppercase.

| Size | Height | Horizontal padding | Text |
| --- | --- | --- | --- |
| Small (`.btn-sm`) | 36px | 16px | 13px |
| Default (`.btn`) | 44px | 20px | 14px |
| Large (`.btn-lg`) | 52px | 28px | 15px |
| Icon (`.icon-btn`) | 40px (36px in dense table rows, 44px touch) | — | 16–18px icon |

| Variant | Surface | Text | Hover | Use |
| --- | --- | --- | --- | --- |
| Primary — `.btn-dark` | `ink` | white | black | Default primary action |
| Accent — `.btn-accent` | `accent` | white | `accent-dark` | Positive operational transition, e.g. Confirm booking, Mark paid |
| Outline — `.btn-outline` | transparent, 1px `line-strong` | `ink` | border `ink` | Secondary action, Cancel |
| Soft — `.btn-soft` | `surface-soft` | `ink` | `surface-soft-hover` | Tertiary action in a group |
| White — `.btn-white` | white | `ink` | `surface-white-hover` | On photography or an ink panel only |
| Inverse ghost | white/20, 1px white/25 | white | white/25 | Secondary action on a photo |
| Danger solid | `danger` | white | `danger-hover` | Final destructive confirmation |
| Danger subtle | transparent, 1px `danger-border-strong` | `danger` | `danger-panel` | Destructive secondary action / danger zone |

**Rules**

- Exactly one primary action per region or task. In Admin, green is never the
  default primary button: use ink for Save, Create, Update, Sign in and normal
  workflow buttons.
- Use accent green for a transition that creates a successful business state
  (confirming a held booking, marking a payment paid, approving and
  publishing) and for the public booking flow. Do not use green for filtering,
  navigation or saving a form.
- Order actions as secondary / cancel first, then primary last. Separate a
  destructive action from the primary action with space or a divider.
- On narrow forms, the primary button may span the available width. In dialogs,
  align actions right on desktop and stack with the primary action last on
  mobile.
- Disabled buttons use 50% opacity and `pointer-events: none`. Prefer an
  enabled button with a clear explanation over a permanently disabled one when
  the user can fix the issue.
- Every async button keeps its label and adds a 14px spinner while `aria-busy`
  is true. Use progressive labels such as `Saving…` instead of swapping to a
  bare spinner.
- Never use a solid green button for deletion, "Mark no-show", suspension or
  other destructive actions.

### 8.2 Links

- Inline links use ink text with a visible 1px underline, `underline-offset:
  4px`; hover darkens the underline to 100% ink. Use a full-ink underline in
  Admin; do not copy the lighter editorial link treatment from public
  long-form content. Do not colour ordinary links green.
- Arrow links (`.link-arrow`) are 14px medium with a 16px trailing arrow. Use
  them for "View all…" or "Explore…" navigation, not for row actions.
- In tables, the primary cell is the record link. It shows ink at medium
  weight and underlines on hover/focus. Do not make the whole row clickable if
  it contains checkboxes or action buttons; make the primary cell the link
  and keep the action cell separate.
- Link focus uses the global ink outline. Hit areas are at least 44px on touch.
- Avoid "click here" and bare "View" when the object can be named ("View
  booking", "Open review").

### 8.3 Form controls

**Standard field**

| Property | Value |
| --- | --- |
| Height | 48px |
| Radius | 12px |
| Background | white |
| Border | 1px `field-border` |
| Padding | 12px 16px |
| Text | 15px / 1.5, `ink` |
| Placeholder | `ink-muted` |
| Hover border | `ink-muted` |
| Focus | border `ink` plus a 1px ink ring (do not add the global offset outline) |
| Invalid | border `danger`, ring `danger` |
| Disabled | `surface-muted` background, `ink-muted` text, not-allowed cursor |
| Read-only | `paper-warm` background, normal ink text |

- Labels sit above fields, 8px above the control. Use the `.label` style: 13px
  medium, `ink-soft`. Mark optional fields with a normal-weight "Optional" in
  `ink-muted`; if using an asterisk for required fields, explain it in a legend.
- Helper text is 13px / 18px in `ink-muted`, 8px below the field. Error text is
  13px / 18px in `danger` with a 16px alert icon. Do not use colour alone.
- Placeholders are examples only, never a replacement for a label. Use the
  `ink-muted` placeholder for contrast.
- Stack fields vertically. Two-column rows are allowed at `md` and above for
  short, related fields; long answers and textareas always span the full form
  width. Form max width is 720px.
- Use a 20px gap between fields and 24–32px between form groups. Group related
  fields inside a white panel with a panel heading.
- Textareas are at least 112px tall and resize vertically.
- Selects use the same field surface, a 16px muted chevron and 40px of right
  padding. Do not rely on native browser arrow styling.
- Dates use the calendar popover: white panel, radius 16px, `line-soft` border,
  `shadow-soft`, 36px day cells. Available dates use `accent-soft` with
  `accent` text; the selected date is ink with white text; unavailable dates
  are muted; sold-out dates have a line-through. Include a legend when
  availability is shown. On touch, give day cells a 44px hit area.

**Choice controls**

| Control | Size | Rest state | Checked/on state |
| --- | --- | --- | --- |
| Checkbox | 20px, radius 4px | 1px `field-border` | `accent` fill, white check |
| Radio | 20px, circle | 1px `field-border` | `accent` dot/ring |
| Switch | 44 × 24px, pill | `field-border` track, white 20px knob | `accent` track |

- Labels are 14px in `ink-soft`, with a 12px gap from the control. The clickable
  row is at least 40px high (44px on touch).
- Use a switch for an immediate on/off preference; use a checkbox when the
  value is saved with the form.
- Card-style checkbox rows use `surface-raised`, a 1px `line-soft` border,
  16px radius and 16px padding. Hover changes the border to `line-strong`.
- Checkbox rows must not rely on hover; the checked mark is always visible.

**Validation and actions**

- Validate on submit and on blur after the field has been touched; do not
  shout at the user while they are still typing the first value.
- Put the message next to the field and give the control `aria-invalid` and
  `aria-describedby` pointing to the message. For a long form, also add an
  error summary at the top that links to each invalid field.
- Preserve everything the operator typed. Success is shown with a success
  message, not a green border.
- Use outline Cancel + ink Save in form action rows. Make the action row sticky
  at the bottom only for long forms, with a white background and top border.

### 8.4 Chips and filters

- Chips are interactive filters, not status labels. Base: 36px high, pill,
  white background, 1px `line-control`, 14px horizontal padding, 13px medium
  `ink-soft`.
- Hover: border `ink`, text `ink`. Selected: `ink` background, white text
  (`.chip-active`). Active chips are black, never green.
- Use a chip group for mutually exclusive or multi-select filters. Give the
  group a label, use `aria-pressed` for toggle chips, and show selected count
  in the toolbar.
- Clear-all is a text button or `.btn-soft`; do not style it as a destructive
  red action.
- On mobile, move the filter body into a right-hand sheet. The sheet footer
  has Clear all (`btn-soft`) and a full-width ink action ("Show N results").
- Filter chips may wrap; never hide the only indication that a filter is
  active behind a horizontal scroll without an affordance.

### 8.5 Badges

- Base: pill, 10px × 4px padding, 11px semibold uppercase, 0.08em tracking,
  no border. Use the tones in [2.5](#25-status-mapping).
- Badges are non-interactive. If it can be clicked, it is a chip or button.
- Use one primary status per entity in a row. Secondary badges (payment,
  verification) may sit next to it with a 6px gap.
- Picture badges use the glass variant (white/20 fill, white/25 border, white
  text, 12px blur) or the solid white variant. Keep them short and
  non-essential; photo contrast must still be handled by the scrim.
- Role labels can use a neutral badge; avoid colour-coding roles.

### 8.6 Cards, panels and KPI cards

**Card:** white, 1px `line-soft`, 16px radius, no shadow. A clickable card
changes its border to `line-strong` on hover. Photo cards place all decision
data below the image, not over it; images use a 4:3 or 4:5 crop, 16px radius
and a 500–700ms image zoom on hover. Linked cards use a 2px ink focus ring with
a 4px offset so the ring is not clipped by the image radius.

**Panel:** white, 1px `line-soft`, 24px radius, 24px padding on mobile and
32px on desktop. Use for a form section, review, record summary or detail
block. A panel may contain a panel title, description and content stack with
24–32px separation.

**Inset panel:** `surface-raised`, 16px radius, 1px `line-soft`, 16–20px
padding. Use inside a white panel for confirmation states, notes, read-only
details or option rows.

**KPI card:** white, 1px `line-soft`, 16px radius, 20–24px padding, no shadow.
It contains:

- an 11px uppercase muted label;
- a 30px semibold value with tabular numerals;
- optional 12px supporting copy;
- optional delta text with an arrow icon: `accent-dark` for positive,
  `danger` for negative, `ink-muted` for neutral. Always include the period
  ("vs previous 30 days") and do not rely on colour alone. The period and
  comparison come from the shared control in
  [8.18](#818-date-range-and-reporting-periods).

Do not turn KPI cards into photo cards, and do not apply accent backgrounds to
more than one card in a group.

### 8.7 Tables and pagination

Tables are the primary Admin surface, so they have a specific treatment.

**Container:** white, 1px `line-soft`, 16px radius, `overflow-hidden`.
Wrap it in a horizontal scroll container; set a min-width on the table rather
than squeezing columns.

| Part | Specification |
| --- | --- |
| Header row | `paper-warm` background, bottom border `line-soft` |
| Header cell | 11px semibold uppercase, 0.08em tracking, `ink-muted`, 12px 16px padding |
| Body cell | 14px / 22px, 14px 16px padding, bottom border `line-soft` |
| Body text | `ink-soft`; primary cell is 14px medium `ink` |
| Row | Minimum height 56px; no zebra stripes |
| Row hover | `surface-raised` |
| Selected row | `surface-hover` with a 2px inset ink left bar and a checked checkbox |
| Last row | No bottom border |
| Numeric columns | Right-aligned, `tabular-nums`, amounts formatted with the record currency |
| Actions | Right-aligned; 36px icon buttons or a visible overflow menu |

- Do not use vertical rules. Group columns with spacing and type weight
  instead.
- Use sortable header buttons with a small chevron and `aria-sort`. The header
  stays visually restrained; the sorted state may use ink text, not a new
  background.
- Sticky headers use the same solid `paper-warm` background (not transparent)
  and a thin bottom border or `0 1px 0` shadow so scrolled content does not
  show through.
- Bulk selection adds a floating or sticky action bar: ink background, white
  text and controls, pill or 16px radius, with a clear "N selected" and a
  Cancel/Deselect action. Use `btn-white` for its main action.
- Empty results show an inline empty state inside the table area, not a blank
  white box. Let the user clear filters from there.
- Loading shows 5–8 skeleton rows with rounded bars on a white container, and
  a screen-reader status ("Loading bookings…"). Do not show a full-page
  spinner when the table layout is already known.
- Pagination sits below the table: previous/next pill buttons, the current
  page as an ink pill, and "Page X of Y" in muted text. Disable unavailable
  buttons at 50% opacity with an accessible label. Reset to page 1 when
  filters change.

### 8.8 Tabs and breadcrumbs

- **Tabs:** pill group. Active tab: ink background, white text, 500 weight.
  Inactive: `ink-soft` text, hover `surface-muted`. Height 36px, 13px text.
  Use a link-style tab with `aria-current="page"` when switching routes; use
  `role="tablist"` and arrow-key navigation for in-page panel switching.
- Keep tab labels short and in sentence case. Do not use underline tabs.
- **Breadcrumbs:** 13px medium `ink-muted`, 16px chevrons in a muted neutral,
  8px gaps. The current page is text, not a link. Show breadcrumbs on detail
  and edit pages; top-level pages start with the page header instead.

### 8.9 Search

**Top-bar search trigger:** 40px high, pill, white, 1px `line-control`, 8px
gap, 16px magnifier icon, 13px label. Include a small 10px `kbd` shortcut hint
where space allows. Collapse to a 40px icon button below `md`.

**Search field:** use the standard field plus a 16px leading icon. The field
has a persistent label outside the toolbar context. A placeholder alone is
not an accessible name.

**Command palette** (for global search):

- Full-screen scrim `black/30` with `backdrop-blur-sm`.
- White panel, max-width 576px, top offset 80–112px, radius 24px, border
  `line-soft`, `shadow-soft`.
- 56px input row with a 20px magnifier, 16px input, and a close button.
- Results area max-height 60vh, 250ms debounce, groups labelled in 11px
  uppercase muted. Result rows: 12px radius, 10px 12px padding, 12px gaps,
  44px thumbnail with 12px radius.
- Hover/focus row uses `surface-hover`, not green.
- Footer separated by `line-soft` with keyboard hints in `kbd` pills.
- Announce loading and empty results; support Escape and return focus to the
  trigger.

### 8.10 Menus, popovers and tooltips

- Menus: white, 16px radius, 1px `line-soft`, `shadow-soft`, 6px padding.
  Items are 36px high, 12px radius, 14px text, 12px horizontal padding.
  Hover/focus uses `surface-hover`; selected items may use `accent-soft` with
  `accent-dark` text. Destructive items use `danger` text.
- Group labels use 11px uppercase muted text. Separators use 1px `line-soft`.
- Menu triggers use a visible focus ring and open on click and keyboard, not
  hover alone. Close on Escape/outside click and return focus to the trigger.
- Popovers follow the same surface and shadow. Anchor with at least 8px of
  space and keep them within the viewport.
- Tooltips: ink background, white 12px text, 8px radius, 10px × 6px padding,
  max-width 280px. Use for icon-only controls and truncated text only; never
  for essential instructions. Touch users must not need a tooltip.

### 8.11 Dialogs, sheets and confirmations

**Dialog** (use Headless UI Dialog or an equivalent accessible primitive):

- Scrim: `rgba(0, 0, 0, 0.40)` with a small backdrop blur.
- Panel: white, 24px radius, 1px `line-soft`, `shadow-soft`, max-width 480px
  (small), 640px (medium) or 800px (large). Padding is 24px mobile and 32px
  desktop.
- Header: 20px semibold title, optional 14px `ink-soft` description. Include
  a 40px close icon button at the top right.
- Body scrolls independently if the dialog is taller than the viewport.
- Footer: actions right-aligned on desktop; stacked with the primary action
  last on mobile.
- Focus is trapped, Escape closes, and focus returns to the trigger. Use
  `aria-modal`, a labelled title and `aria-describedby` pointing to the
  description. No nested dialogs.

**Sheet / drawer:**

- White, full height, width 320–400px (max 90vw), border-left `line-soft`,
  large float shadow.
- Used for the mobile sidebar, mobile filter body and contextual record
  previews.
- Header is 72px with a title and close `.icon-btn`; the body scrolls; the
  footer is sticky with a top border.

**Confirmation:**

- Use a dialog for irreversible or bulk actions, payment adjustments, role
  changes and deletion. The title states the consequence as a question
  ("Delete this tour?"), the body explains what will happen, and the confirm
  button repeats the verb ("Delete tour"), never "OK".
- Danger confirm uses a solid `danger` button. Initial focus goes to Cancel,
  not the destructive action. Keep Cancel as an outline button.
- For a low-risk single-record status change, an inline confirmation panel
  inside the record is allowed: `surface-raised`, 16px radius, 16px padding,
  explicit secondary/primary buttons. Do not use browser `confirm()` or
  `alert()`.
- A cancellable destructive flow must not silently lose the user's previous
  state if the request fails; keep the dialog open with an inline error.

### 8.12 Toasts, alerts and banners

**Toast:** ink background, white text, 16px radius, `shadow-float`, 16px
padding, max-width 448px (Admin placement: bottom-right on desktop,
bottom-centre on mobile). Include a 36px icon disc: `accent` for success,
white/15 for neutral. Title 14px medium, supporting text 13px white/70.
Actions are small white pills. Dismiss with a 40px icon button (44px touch).
Auto-dismiss after 6 seconds, pause on
hover/focus, and never auto-dismiss errors that need a decision. Use
`role="status"`/`aria-live="polite"` for confirmations and `role="alert"` for
errors.

**Inline messages:**

- Success: `accent-soft` background, `accent-dark` text, 12px radius, 12px
  16px padding, 16px icon, 14px text, 8px gap. Use for saved states and
  confirmations.
- Error: `danger-panel` background, 1px `danger-border`, 16px radius, 20px
  padding, `ink-soft` body and a 16px danger icon. Put the action (if any)
  below the message. Error alerts use `role="alert"`.
- Warning: `warning-soft` background, `warning` text, 12px radius, 12px 16px
  padding. Use for holds expiring, missing payment and policy reminders.
- Informational: `surface-muted` background, `ink-soft` text, no border. Do
  not introduce blue.
- A page-level banner sits above the filters/table with 16–24px bottom margin
  and never overlaps controls. Do not stack more than two banners.

### 8.13 Loading, empty and error states

- **Loading:** prefer a skeleton that matches the final layout. Lines are 12px
  rounded bars in `surface-muted` or `surface-pressed`; images are
  `surface-media`. Use the standard pulse, no shimmer gradients.
- **In-button loading:** 14px spinner, keep the label, `aria-busy`, disable
  clicks.
- **Empty (full page or major region):** centred, white panel or `paper-warm`
  region, 24px radius, 64–80px vertical padding. 56px icon disc, 24px
  semibold heading, 14px muted copy (max 480px), then one ink/one outline
  action. The copy says what the empty state means and how to fill it, not
  just "No data".
- **Inline empty (table/panel):** 16px radius, dashed `line-strong` border,
  `surface-raised`, 48px vertical padding, 14px muted copy and a secondary
  action to clear filters.
- **Error:** show what happened, keep the user's context, and provide a
  recovery action ("Try again", "Back to bookings"). Do not expose stack
  traces or raw API detail in the primary message. A support reference can be
  secondary.
- **Access states:** use a 403 "You don't have access to this area" screen
  with a return action rather than silently redirecting. Use a 404/500 state
  card matching the public ErrorState pattern for truly exceptional routes.

### 8.14 Avatars and thumbnails

- Use a circular avatar for people (see [section 7](#7-iconography-brand-and-imagery))
  and a 12px-radius square thumbnail for records (tours, attractions,
  destinations). Both use `object-cover` and a `surface-media` placeholder.
- Person avatars follow the ink-circle/white-initials fallback in
  [section 7](#7-iconography-brand-and-imagery). Record thumbnails fall back to
  `surface-media` with a 20px muted outline icon. Do not use a coloured avatar
  palette.
- Image-only cells have an accessible name. If the image is supplementary
  beside a visible label, use empty alt text.

### 8.15 Maps

If the Admin shows locations or edits coordinates, reuse the public map shell
rather than embedding a provider map with default chrome.

- Frame: 16px radius, 1px `line-soft` border, `surface-media` background. Set
  an explicit height (360–480px for detail panels).
- Use Mapbox Light as the default style, with Satellite Streets as the optional
  alternative. Do not introduce a dark map style.
- Map style toggle: a white/95 pill with 1px `line-soft`, 4px padding and
  `shadow-sm`. The selected style is an ink pill with white text; the other is
  `ink-soft` text with a `surface-hover` hover.
- Map controls and reset actions are 40px white/95 circles with 1px
  `line-soft`, `shadow-sm`, ink icons and a 16–18px icon, with a 44px touch
  target. Put navigation controls top-right and attribution bottom-right.
- Markers are ink circles with a white 20px icon and a small shadow. Do not
  use provider-default red pins. Selection may switch a marker to `accent`.
- Popups: white, 16px radius, 1px `line-soft`, 16px padding, `shadow-soft`.
  Title 16px medium ink, body 13px / 18px `ink-soft`, close icon button 40px
  (44px touch).
- If the map cannot load, show a white or `surface-raised` panel with the
  address and an "Open in Google Maps" action. Reserve the dotted
  `map-fallback` pattern (`#f2efe7` with `#d9d3c5` dots on an 18px grid) for
  missing map/media previews, not as a substitute for content.

### 8.16 File uploads and media

Use the public `ProfilePhotoForm` as the baseline for single-file uploads and
extend it for content media.

**Single-file field**

- Container: 48px high, 12px radius, white, 1px `field-border`, with a label
  above and 13px / 18px helper copy below. The native file picker is fine and
  should remain keyboard-accessible.
- Style the native picker action with a `surface-muted` fill, ink 14px medium
  text, 10px 16px padding and `surface-soft-hover` on hover. Keep the field
  container's 12px radius; do not turn the picker into a separate pill.
- State accepted formats and the maximum file size before selection. The
  public profile-photo rule is JPEG, PNG, GIF or WebP up to 4 MB; every Admin
  media field must state its own limits.
- Show a small preview after selection: 64px circle for a profile photo, or a
  64px square with 12px radius for a content asset. Keep the file name and
  "Replace" action available.

**Multi-file drop zone**

- Use a dashed `line-strong` border, `surface-raised` background, 16px radius
  and 24–32px padding. Centre a 40px icon disc, a 14px medium instruction and
  13px muted format/size limits.
- On drag-over, change the border to `ink` and the background to white. Focus
  uses the normal 2px ink ring.
- If drag-and-drop is not supported, keep a normal labelled file input and
  button as the keyboard and assistive-technology path.
- Do not use a drop zone for a single small file where the native picker is
  simpler.

**Upload state and validation**

- Validate type and size before uploading; put the error next to the offending
  file and keep the rest of the form intact. State limits in advance so the
  error is not the first time the operator learns them.
- Show one row per file while uploading: thumbnail, truncated file name,
  size, and a 4px progress bar on `surface-muted` with an `accent` fill.
  The bar uses `role="progressbar"` with a name that includes the file,
  `aria-valuemin="0"`, `aria-valuemax="100"` and `aria-valuenow` (or
  `aria-valuetext` when indeterminate). Announce completion and failure in a
  live status region. Include Cancel/Remove as a 40px icon button (44px touch)
  and provide Retry on failure.
- The submit button keeps its label with a spinner and `aria-busy`, as for
  every other async action. Do not lock the page behind a full-screen upload
  overlay.
- A successful upload gets an inline success message or toast. Failed uploads
  do not auto-dismiss and remain visible next to the file.

**Gallery and cover image**

- Gallery grid: 2 columns on mobile, 3 at `sm`, 4 at `xl`, 16px gaps. Each
  image is a 4:3 or 16:10 crop with a 12px radius. The selected image has a
  2px ink border and a 4px offset ring.
- Ordering controls use a 20px grip icon in muted ink. Provide move
  earlier/later buttons for keyboard and touch users; announce the new
  position. Reordering is saved with the record, not per drag.
- Mark one image as **Cover** with the on-photo glass badge and a check icon.
  If the cover state needs a positive tone, put a separate "Cover" status in
  the item's metadata row below the image, not on the photo. A cover choice is
  required when a gallery is non-empty; do not let the last image be removed
  without confirming the cover change.
- Each content image needs alt text. Collect it in the gallery item's edit
  panel (14px field, 13px helper). Allow an explicit "decorative" option only
  when that is genuinely true.
- Adding or removing an image is reversible until Save. Permanent deletion
  from a media library requires the normal destructive confirmation.
- Do not use hover-only edit/delete controls. Keep the image action buttons
  focusable, named and visible on touch.

### 8.17 Rich text and content editing

On the public site, tour and attraction descriptions are rendered as plain
text with line breaks preserved (`whitespace-pre-line`, 15px / 28px,
`ink-soft`), not as HTML. Legal pages are static React pages rendered through
`LegalPage` with `.prose prose-lg`. This frontend has no content API for
rich text or legal copy. Keep that distinction in Admin:

- Use a plain `textarea` for tour and attraction summaries/descriptions and
  for any field the API stores as plain text. Preserve blank lines, keep the
  720px maximum width and the standard field styling, and show a character
  counter where the API has a limit. Do not introduce HTML or a rich-text
  editor unless the API and public template both support it.
- Do not build legal-page editing into the current Admin scope. Legal copy
  lives in code (`pages/terms.js`, `pages/privacy.js`, `pages/cookies.js`);
  it needs a content API and a public renderer before it can become Admin
  content.
- Rich-text authoring is therefore a future pattern. Add it only when a
  content API stores markup and the public template renders that markup. If
  that happens, use `.prose prose-lg` unchanged for the editor preview and
  rendering. The public legal body is 18px / 32px; its headings, lists and
  links come from that public prose recipe. Do not invent a second rich-text
  scale.
- Allowed structure: paragraphs, H2, H3, bold, links, bulleted and numbered
  lists, blockquotes and horizontal rules. Do not allow H1 (the page title is
  the H1), arbitrary font family, font size, text colour, background colour or
  free-form alignment. Do not use page-title or display sizes inside rich
  text. Italic is not part of the type system; use bold or structure for
  emphasis.
- Where the public prose variables apply, keep body `ink-soft`, headings
  `ink`, bullets neutral (`#b9b4aa`), blockquotes ink with an ink rule, and
  table borders `#d9d5cd` / `#e9e6e0`. Use the public link treatment in the
  preview; interactive Admin links use a full-ink underline.
- Editor surface: white panel, 1px `line-soft`, 16px radius, 24px padding on
  desktop and 16px on mobile, 720px maximum width. Toolbar buttons are 40px
  icon controls with 16–18px icons, 6px gaps and an ink-filled active state,
  with a 44px touch target. The toolbar sits at the top and may be sticky
  within a long editor.
- A preview mode uses a white panel with 24–32px padding and the same prose
  measure. Render sanitized content only; never inject unsanitized HTML.
- Images inserted into content follow the media rules: 16px radius, required
  alt text, optional 13px muted caption. Do not include image style or
  alignment pickers; the public page controls presentation.
- Show an unsaved-changes indicator next to Save and guard navigation away
  from a dirty editor. Preview opens inline or in a dialog; it does not lose
  the editor contents.

### 8.18 Date range and reporting periods

Dashboards and reports use one shared reporting-period control per page.

- Trigger: 40px pill, white, 1px `line-control`, 13px medium text, 16px
  calendar icon and a chevron. It shows the active range ("Nov 1 – Nov 30,
  2026"). On mobile it spans the available width.
- Default: Last 30 days. Presets: Today, Last 7 days, Last 30 days, This month,
  Last month, This year and Custom. A preset applies immediately and closes
  the popover; Custom reveals From and To date fields with an explicit
  "Update" ink button and Cancel outline button.
- Popover: white, 16px radius, 1px `line-soft`, `shadow-soft`, 16px padding,
  360–420px wide. Presets are 36px menu rows with hover `surface-hover`; the
  selected preset uses `accent-soft` / `accent-dark` plus a 16px check icon.
  Use radio-group semantics (`role="radiogroup"` / `role="radio"` with
  `aria-checked`); colour is not the only selected-state cue.
- Use the standard calendar popover for each custom date. Validate that From
  is not after To and show the error inline. If the report has a maximum range,
  state it below the fields.
- Reporting days use **Africa/Harare (CAT, UTC+2)**. Show that timezone in the
  control's accessible description and as a small caption under the popover
  (or in the report footer). Do not silently use the browser's timezone.
- While the selected period is loading, keep the previous charts and numbers
  in place with `aria-busy` and a busy indicator; do not flash an empty state.
  The trigger may show a 14px spinner.
- Put the selected period in the URL query string for shareable dashboards:
  for example `?period=last-30-days`, or
  `?period=custom&from=2026-11-01&to=2026-11-30`. Encode the custom dates as
  well as the preset. When comparing periods, label the comparison explicitly
  ("vs previous 30 days") and make sure it uses the same range length and
  timezone.
- Do not give each chart its own date picker. If one visualisation uses a
  different period, label it directly and make the exception obvious.
- On mobile, the popover becomes a bottom sheet, the date fields stack, and
  the Update/Cancel actions span the sheet width.

---

## 9. Admin shell and page patterns

### 9.1 Shell

```text
┌──────────────── 264px ────────────────┬──────────────────────────────────────┐
│ Brand / optional Admin capsule        │ Top bar — 72px                        │
│                                       │ Search · notifications · help · user │
│ Navigation                            ├──────────────────────────────────────┤
│                                       │ Page header (title, description,     │
│                                       │ actions)                             │
│                                       │                                      │
│                                       │ Filters / content / tables           │
│ Account / View website                │                                      │
└───────────────────────────────────────┴──────────────────────────────────────┘
```

**Sidebar**

- White, full viewport height, width 264px, right border `line-soft`.
- Brand block is 72px high with 24px horizontal padding and a bottom border.
- Nav padding is 16px horizontal, 20px vertical. Section labels are 11px
  uppercase semibold with 0.14em tracking in `ink-muted`.
- Nav items are 44px high, 12px radius, 12px horizontal padding, 12px gap,
  13px medium text, 18px icons. At rest: `ink-soft` text and `ink-muted` icons.
  Hover: `surface-muted` fill and ink text. Active: ink fill, white text and
  white icon. Only the active destination is filled; an expanded group parent
  shows a chevron and uses ink text.
- Use sections to group destinations (for example Overview, Operations,
  Content, People, Settings). Keep labels short; the final information
  architecture depends on the Admin feature set, but every item must have a
  clear object name.
- Footer: top border `line-soft`, 16px padding. Show the signed-in user with
  a 36px avatar, truncated name and email. Include a "View website" link with
  an external-link icon and a sign-out action. Do not put marketing links in
  the main nav.

**Top bar**

- 72px high, white, `sticky top-0`, `z-50`, bottom border `line-soft`.
  Use a translucent white (`bg-white/95 backdrop-blur-xl`) only if the public
  style requires it; a solid white bar is safer over dense content.
- Left: mobile menu button (below `lg`) and, where useful, a compact
  breadcrumb or current context label.
- Right: search trigger, notifications icon button, help icon button, and
  account avatar menu. Use 40px circular `.icon-btn` controls. Notification
  unread dot is 8px in `accent`, with an accessible count — never colour
  alone.
- Account menu contains the signed-in email, Profile/Settings, View website
  and Sign out. Use the menu treatment from [8.10](#810-menus-popovers-and-tooltips).

**Page header**

- Use `.title-lg` for the single `h1`; optional `.eyebrow` above it, a
  description up to 680px wide (15px / 24px `ink-soft`), and an action group
  aligned to the right on desktop. On mobile, actions wrap below the
  description.
- Keep 24px below the header on mobile and 32px on desktop before the first
  content block. Do not put the header in its own large card or in a
  full-bleed photograph.
- Primary action is ink. Page-level destructive actions live beside the
  record actions, not in the header of a list.

### 9.2 Page patterns

**Overview / dashboard**

- Page header, then any required warning banners, then KPI cards in a
  responsive 4/2/1 grid.
- Below the KPI row, a 2-column layout on `xl`: charts or a bookings summary
  in the wider column and recent activity or tasks in the narrow column.
- Use at most one ink hero banner on a dashboard and never use a decorative
  photo. Keep the first viewport focused on numbers and next actions.

**Index / list**

- Page header with the primary "Create…" action.
- Toolbar: search field, status chips or filter button, optional sort. Keep
  it to one wrapped row; do not stack six filters above the table.
- Results count label above the table. Table or card list. Pagination below.
- On mobile, keep search and the primary filter visible; move the rest into a
  sheet.

**Detail**

- Breadcrumbs above the page header. Header contains the record title,
  status badges, key metadata and the primary record action.
- Two columns at `xl`: main content panels in the wide column and a 320–360px
  sticky summary/action rail. At smaller widths, the rail stacks above the
  main content when it contains the primary action, or below it when it is
  supplementary.
- Keep destructive actions in a clearly separated section at the bottom of
  the page, or in the rail under a divider. Do not put them next to Save.
- The rail is a white panel with a 1px `line-soft` border, 16–24px radius and
  20–24px padding. No shadow unless it actually floats.

**Create / edit form**

- Breadcrumbs/back link, header, then a form max-width of 720px.
- Group fields into white panels with panel titles. Save/Cancel actions follow
  the form rules in [8.3](#83-form-controls). For long forms, use a sticky
  bottom action bar and show unsaved-state feedback on navigation.
- Use read-only detail panels for immutable values (booking reference, dates
  already paid) rather than disabled inputs.

**Sign in**

- Reuse the public split-screen `AuthShell`: a roughly 50/50 desktop split
  (the source uses `1.05fr / 1fr`), the photo panel in ink with a dark
  top-to-bottom scrim, white brand and a short brand statement, and a white
  form panel.
- Right side: back link, "Welcome back" title at the base page-title size
  (`text-3xl`, 30px / 36px, semibold), not display type. Follow with the
  subtitle and a single-column form, max-width 384px, with one primary ink
  button. On mobile, hide the photo panel and show the brand above the form.
- Admin sign-in should say "Visit Zimbabwe Admin" in the document title and
  should not expose public navigation.

**Settings**

- Pill tabs across the top of the settings area on desktop; a horizontal
  scroll strip on mobile.
- Each tab is a set of white panels, not one very long page. Save actions sit
  inside the active panel or in a sticky footer.

### 9.3 Responsive behaviour

- Shrink the sidebar before shrinking data. Do not hide the page title or the
  top-bar search action to preserve navigation width.
- At 1024px, favour 2-column KPI cards and table horizontal scrolling over
  cramped five-column tables. At 768px, most tables need either a card
  transformation or an explicit scroll container.
- Dialogs become bottom sheets or full-height sheets under 640px; keep the
  title, close button and primary action visible.
- The sticky bottom action bar must account for safe-area insets on mobile.
- Test with browser zoom at 200% and with long words, long emails and long
  booking references. Truncate with a title/accessible label where necessary,
  but never truncate the primary action.

### 9.4 Data visualization

Charts are a restrained extension of the palette:

- Series order: `accent` `#0e7a44`, `ink` `#151515`, `ink-muted` `#707070`,
  `field-border` `#8f8a80`. Each of these reaches at least 3:1 against white.
  Use `accent-soft` and `surface-muted` only as backgrounds or area fills;
  outline or label the series with `accent` or `ink`.
- Do not introduce a rainbow chart palette. If a chart needs more than four
  categories, use small multiples, direct labels or grouping rather than more
  colours. Use warning and danger tones only when the data literally
  represents those states.
- Do not use `paper-sand` or `line-soft` as data colours; they do not have
  enough contrast against a white card to carry meaning.
- Use 2px lines, 8px markers, 4px radius on bar ends and a maximum of four
  gridlines. Gridlines are `line`; axis labels are 12px `ink-muted`; data
  labels are 12–13px `ink`.
- Tooltips use the ink surface: ink background, white text, 12px radius, 8px
  16px padding, no shadow beyond `shadow-soft`.
- Never rely on colour alone. Direct-label series or provide a legend with
  text. Provide a table alternative or summary for key figures.
- Use the shared reporting-period control in [8.18](#818-date-range-and-reporting-periods)
  rather than a date picker per chart. State the comparison period and
  timezone.
- No 3D charts, gradients under lines, animated auto-scrolling or candy-colour
  breakdowns.

---

## 10. Accessibility

Target **WCAG 2.2 AA**. The visual system is designed to support it; the
following are non-negotiable.

- **Landmarks and headings:** one `<main>`, a labelled primary navigation, a
  descriptive page title, one `h1` per page, and headings in order. A skip link
  is the first focusable element.
- **Focus:** every interactive element has a visible focus indicator. Use
  `:focus-visible` with a 2px ink outline and 2px offset; on dark or photo
  surfaces use white. Never remove focus styling without an equally visible
  replacement.
- **Keyboard:** all menus, dialogs, tabs, date pickers and command palette
  results are reachable and operable. Escape closes overlays and returns focus
  to the trigger. Arrow keys move within menus, tabs and calendars.
- **Forms:** every control has a persistent visible label. Placeholders are not
  labels. Help and error text are linked with `aria-describedby`; invalid
  fields use `aria-invalid`. Errors are announced via `role="alert"` or an
  error summary. Do not mark required fields using colour alone.
- **Dialogs:** `aria-modal`, labelled title, trapped focus, no background
  interaction, body scroll lock. Confirmations use explicit action labels.
- **Tables:** use real `<table>`, `<th scope="col">`, and `aria-sort` where
  sortable. Numeric alignment must not remove header association. If the
  table becomes cards on mobile, the card labels carry the column meaning.
- **Status and colour:** status always has text; charts use labels/legends;
  links are not identified by colour alone. Do not use `ink-muted` on
  `surface-muted` for text. Use the contrast pairings in [2.6](#26-contrast-and-colour-rules).
- **Targets:** touch targets are at least 44 × 44px. A compact control may look
  36px on desktop (small button, chip, tab, menu row, calendar cell), but it
  needs a 44px touch hit area. Desktop table icon buttons may be 36px only
  with an equivalent target. Icon buttons are 40px by default. Do not rely on
  hover for any action.
- **Motion:** reduced-motion preferences are honoured. No content flashes more
  than three times per second. Loading and error states remain usable without
  animation.
- **Media:** meaningful images have alt text; decorative images use empty alt
  text. Charts have a text summary. Icons that convey meaning have accessible
  names.
- **Zoom and reflow:** do not disable zoom. At 200% zoom, content must remain
  readable, controls usable and the page free of two-dimensional page scroll.
  Tables may scroll inside their own container.
- **Feedback:** every async action has a pending, success and failure state.
  Loading controls expose `aria-busy`; toasts/live regions announce changes
  without stealing focus.

---

## 11. Content and tone

- **Voice:** warm, direct and human, like a knowledgeable local host. Not
  corporate, not cute, not over-explanatory.
- **Case:** sentence case for headings, labels, buttons, chips, menu items and
  statuses. Uppercase only as a styling treatment for eyebrows, badges and
  table headers.
- **Actions:** start with a verb and name the object on a button — "Save
  changes", "Confirm booking", "Invite team member", "Delete tour". Avoid
  "Submit", "OK" and bare "Yes". Destructive buttons repeat the verb.
- **Terms:** use **traveller** (not "customer" or "guest" in Admin UI),
  **operator** for tourism operators, **booking** and **reservation** as the
  product uses them, **payment status** for payment state, and **Sign in**
  (not "Log in"). Use **Wishlist** as the product label.
- **Errors:** say what happened, what it means and what to do next. Keep the
  primary message plain; technical codes and request IDs go in a secondary line
  or details panel. Do not blame the user.
- **Empty states:** explain why the area is empty and what action fills it.
  "No bookings need attention" is better than "No data".
- **Confirmation:** state the consequence of the action in the dialog body,
  including any irreversible effect (emails sent, capacity released, records
  deleted).
- **Numbers and dates:** use `en-US` formatting to match the public site:
  `December 16, 2026`, `$1,250.00`, `1,204`. Show the currency code when a
  record is not USD. Use tabular numerals in tables and metrics. Label the
  timezone on time-sensitive screens when the operator may not be in Zimbabwe.
- **Ellipsis and symbols:** use the single ellipsis character (`…`) in loading
  labels and truncation; use a true minus/en dash for ranges where appropriate.
  Do not use emoji as status or icon substitutes.
- Avoid unnecessary words: "Save" is enough on a settings panel that already
  says what it saves; "Confirm booking" is better than "Yes, confirm". Keep
  helper copy to one or two short sentences.

---

## 12. Implementation notes

### 12.1 Stack and assets to reuse

- The Admin app ships the two Instrument Sans WOFF2 files in
  `apps/admin/public/fonts/` (copied from the public app). Keep them in sync,
  and reuse the public `@font-face` declarations, including both unicode ranges
  and `font-display: swap`.
- The Admin app uses React 19 with Heroicons and Headless UI for accessible
  primitives. Framer Motion is optional and should be limited to state
  transitions, with reduced-motion support.
- The Admin app ships the existing favicon, apple-touch-icon and 192/512px
  icons copied from the public app. Do not generate a new brand mark.
- Keep the Admin build light-only: set `color-scheme: light` and do not ship a
  dark-mode toggle. Remove unused dark-mode utilities rather than leaving
  them half-wired.
- Admin pages should be `noindex, nofollow`. Use the document title pattern
  `{Page} | Visit Zimbabwe Admin`.

### 12.2 Token CSS

The following is the starting token layer. It mirrors the values in this guide.
Use it directly or translate the same names and values into the Admin's styling
system; do not add alternate names for the same colour.

```css
:root {
  color-scheme: light;

  /* Ink */
  --color-ink: #151515;
  --color-ink-soft: #454545;
  --color-ink-muted: #707070;

  /* Paper and surfaces */
  --color-paper: #ffffff;
  --color-paper-warm: #f7f6f2;
  --color-paper-sand: #eee8dc;
  --color-surface-muted: #f3f1eb;
  --color-surface-raised: #fbfaf8;
  --color-surface-hover: #f5f3ee;
  --color-surface-soft: #f1efe9;
  --color-surface-soft-hover: #e8e5dd;
  --color-surface-white-hover: #f4f2ed;
  --color-surface-media: #efede6;
  --color-surface-pressed: #eeeae2;

  /* Lines */
  --color-line: #e9e6e0;
  --color-line-soft: #ebe8e1;
  --color-line-control: #e3dfd7;
  --color-line-strong: #dcd8d0;
  --color-field-border: #8f8a80;

  /* Accent and feedback */
  --color-accent: #0e7a44;
  --color-accent-dark: #0a5c34;
  --color-accent-soft: #e9f3ec;
  --color-warning: #8a4b12;
  --color-warning-soft: #fdf3e7;
  --color-danger: #8f2d1e;
  --color-danger-hover: #7a2619;
  --color-danger-soft: #fdf0ed;
  --color-danger-panel: #fdf5f3;
  --color-danger-border: #f0d6d1;
  --color-danger-border-strong: #e3bdb5;

  /* Layout */
  --app-sidebar-width: 264px;
  --app-topbar-height: 72px;
  --app-content-max: 1600px;
  --app-form-max: 720px;
}

html {
  background: var(--color-paper-warm);
  scroll-behavior: smooth;
  -webkit-tap-highlight-color: transparent;
}

body {
  background: var(--color-paper-warm);
  color: var(--color-ink);
  font-family: "Instrument Sans", ui-sans-serif, system-ui, sans-serif,
    "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol",
    "Noto Color Emoji";
  font-size: 0.875rem;
  line-height: 1.375rem;
  -webkit-font-smoothing: antialiased;
  font-feature-settings: "ss01", "ss03", "ss12", "ss09", "kern";
  text-rendering: optimizeLegibility;
}

h1,
h2,
h3,
h4,
h5,
h6 {
  color: var(--color-ink);
  font-weight: 600;
  letter-spacing: -0.03em;
  text-wrap: balance;
}

p {
  text-wrap: pretty;
}

::selection {
  background: var(--color-ink);
  color: #ffffff;
}

:focus-visible {
  outline: 2px solid var(--color-ink);
  outline-offset: 2px;
}

input,
select,
textarea {
  color-scheme: light;
}

@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }

  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### 12.3 Tailwind theme

The Admin uses Tailwind 3.4 with the forms plugin and consumes the shared preset
`@visit-zimbabwe/config/tailwind-preset` (`packages/config/tailwind-preset.js`),
so it already carries the tokens below. The class names in the component
sections assume these names. The minimal theme is kept here as a reference; the
app config only adds its content paths and plugins.

```js
// Reference Tailwind theme (the admin consumes the shared preset)
const defaultTheme = require("tailwindcss/defaultTheme");

module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Instrument Sans", ...defaultTheme.fontFamily.sans],
      },
      colors: {
        ink: {
          DEFAULT: "var(--color-ink)",
          soft: "var(--color-ink-soft)",
          muted: "var(--color-ink-muted)",
        },
        paper: {
          DEFAULT: "var(--color-paper)",
          warm: "var(--color-paper-warm)",
          sand: "var(--color-paper-sand)",
        },
        surface: {
          muted: "var(--color-surface-muted)",
          raised: "var(--color-surface-raised)",
          hover: "var(--color-surface-hover)",
          soft: "var(--color-surface-soft)",
          "soft-hover": "var(--color-surface-soft-hover)",
          "white-hover": "var(--color-surface-white-hover)",
          media: "var(--color-surface-media)",
          pressed: "var(--color-surface-pressed)",
        },
        line: {
          DEFAULT: "var(--color-line)",
          soft: "var(--color-line-soft)",
          control: "var(--color-line-control)",
          strong: "var(--color-line-strong)",
        },
        field: "var(--color-field-border)",
        accent: {
          DEFAULT: "var(--color-accent)",
          dark: "var(--color-accent-dark)",
          soft: "var(--color-accent-soft)",
        },
        warning: {
          DEFAULT: "var(--color-warning)",
          soft: "var(--color-warning-soft)",
        },
        danger: {
          DEFAULT: "var(--color-danger)",
          hover: "var(--color-danger-hover)",
          soft: "var(--color-danger-soft)",
          panel: "var(--color-danger-panel)",
          border: "var(--color-danger-border)",
          "border-strong": "var(--color-danger-border-strong)",
        },
      },
      borderRadius: {
        "4xl": "2rem",
      },
      boxShadow: {
        soft: "0 18px 50px -24px rgba(21, 21, 21, 0.28)",
        float: "0 18px 50px -24px rgba(21, 21, 21, 0.35)",
      },
      zIndex: {
        10: "10",
        40: "40",
        50: "50",
        100: "100",
        110: "110",
        120: "120",
        130: "130",
        140: "140",
      },
    },
  },
  plugins: [require("@tailwindcss/forms")],
};
```

Because these colours are CSS variables, do not use Tailwind opacity modifiers
such as `bg-accent/10`; use the dedicated soft token instead. White and black
overlays (`bg-white/20`, `bg-black/40`) can still use Tailwind's built-in
colours.

### 12.4 Component recipes to port from the public site

The public `apps/web/styles/global.css` contains working definitions for `.wrap`,
`.section`, `.display`, `.display-sm`, `.title-lg`, `.lede`, `.meta`,
`.eyebrow`, `.btn` and its variants, `.icon-btn`, `.field`, `.field-warm`,
`.label`, `.chip`, `.chip-active`, `.card`, `.card-soft`, `.badge-glass`,
`.badge-solid`, `.link-arrow` and the reduced-motion handling. Port those
definitions, then apply the Admin-specific changes in this guide:

- use `field-border` for form fields instead of `line-control`;
- use the surface tokens and page layout from sections 4 and 9;
- add the table, KPI, shell and command-palette patterns described above;
- port the map shell only if a map is needed (see [8.15](#815-maps));
- do not port the public hero, editorial image, footer or marketing helpers
  into the Admin app.

---

## 13. QA checklist

Before shipping a new screen or component:

- [ ] The screen uses only the tokens in this guide; no new hex values or
      shadows. Gradients are limited to documented photography scrims.
- [ ] The page background is `paper-warm` (except the sign-in split and
      standalone exception states), the content panels are white, and each
      panel has one clear purpose.
- [ ] There is one `h1` using the page-title scale (or `.display-sm` on a
      standalone exception-state screen); headings are in order.
- [ ] Buttons are sentence case, pill-shaped and correctly ordered. Ink is the
      primary action; green is used only for positive state transitions.
- [ ] Forms have persistent labels, visible focus, inline errors, help text
      where needed and a sensible tab order.
- [ ] Tables have real headers, alignment, empty/loading/error states and
      pagination that resets on filter changes.
- [ ] Loading, empty, error and permission states are designed, not omitted.
- [ ] The layout works at 390px, 1024px and 1440px, with no page-level
      horizontal scroll.
- [ ] Keyboard-only use is possible; focus is never lost; Escape closes
      overlays.
- [ ] Status is not communicated by colour alone. Text contrast meets 4.5:1
      for normal text and 3:1 for large text and UI boundaries.
- [ ] Motion respects reduced-motion settings and is not required to
      understand content.
- [ ] All actions have pending, success and failure feedback, and async
      controls use `aria-busy`.
- [ ] The Admin app is light-only, `noindex`, and uses the Visit Zimbabwe brand
      assets rather than the older public logo files.

If a new need cannot be met with these patterns, extend the system
deliberately: choose the nearest existing token, document the addition here
and update this guide in the same change. Do not let the Admin app accumulate
one-off colours, fonts or radii.

---

## Source map

| Concern | Public source |
| --- | --- |
| Colour, type and component classes | [`apps/web/styles/global.css`](../apps/web/styles/global.css) |
| Theme tokens and legacy palette | [`packages/config/tailwind-preset.js`](../packages/config/tailwind-preset.js) |
| Brand mark | [`packages/ui/Brand.js`](../packages/ui/Brand.js) |
| Fonts | [`public/fonts/`](../apps/web/public/fonts/) |
| Primary button and field recipes | `.btn*`, `.field*`, `.label` in `apps/web/styles/global.css` |
| Status tones | [`components/bookings/BookingStatusBadge.js`](../apps/web/components/bookings/BookingStatusBadge.js) |
| Cards and metadata | [`components/common/PlaceCard.js`](../apps/web/components/common/PlaceCard.js) |
| Panel form section | [`components/account/ProfileSection.js`](../apps/web/components/account/ProfileSection.js) |
| Menus and search | [`components/common/Navbar/nav.js`](../apps/web/components/common/Navbar/nav.js), [`components/common/SearchDialog.js`](../apps/web/components/common/SearchDialog.js) |
| Drawers and dialogs | [`components/common/FilterDrawer.js`](../apps/web/components/common/FilterDrawer.js) |
| Maps | [`components/common/MapView.js`](../apps/web/components/common/MapView.js) |
| Media upload | [`components/account/ProfilePhotoForm.js`](../apps/web/components/account/ProfilePhotoForm.js) |
| Legal-page prose (future rich-text baseline) | [`apps/web/components/common/LegalPage.js`](../apps/web/components/common/LegalPage.js), `.prose` / `.prose-lg` in `apps/web/styles/global.css` |
| Toast style | [`components/common/WishlistToast.js`](../apps/web/components/common/WishlistToast.js) |
| Empty states | [`pages/saved.js`](../apps/web/pages/saved.js) |
| Editorial hero | [`components/common/EditorialHero.js`](../apps/web/components/common/EditorialHero.js) |

_Last updated: 16 December 2026._
