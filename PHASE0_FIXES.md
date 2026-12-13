# Phase 0 implementation notes

This is the change record for the Phase 0 fixes from [UX_UI_REVIEW.md](UX_UI_REVIEW.md). It is not a new review; it documents what changed, how it was verified, and what is deliberately deferred.

## What changed

### 1. Removed the legacy `<Link><a>` pattern (P0-1)

Converted 50 links across 18 files to the Next 13+ API:

```jsx
// before
<Link href="/x"><a className="…">Label</a></Link>

// after
<Link href="/x" className="…">Label</Link>
```

This removes the 42 nested anchors in the rendered page, the React #418 hydration mismatch, and the `next dev` 500 (`Invalid <Link> with <a> child`). Affected areas include the navbar, footer, hero CTAs, breadcrumbs, login/signup, Meet in Zimbabwe and the home cards.

Guard added: `scripts/check-legacy-links.mjs`, wired into `npm run verify` as `check:legacy-links`.

### 2. Applied the dark theme consistently (P0-2)

- `tailwind.config.js`: `darkMode: 'class'`.
- `pages/_document.js`: `<Html lang="en" className="dark">`.
- `styles/global.css`: base body background/text, `color-scheme: dark`.
- Muted text in the booking form, contact page, pagination, legal pages, footer newsletter and login/signup surfaces now uses dark-theme values instead of light-mode defaults.
- Login/signup are now dark, have a “Back to Visit Zimbabwe” link, and use black text on the yellow primary button.
- Newsletter footer input text changed from `text-gray-900` to white.
- Login/signup “Google” buttons and the non-functional “Remember me” control were removed rather than left as dead controls.
- Forgot-password now distinguishes success (green) from failure (red) and has a loading state.

### 3. Repaired the link graph (P0-3)

- `ExperienceCard` now normalises links: `/tours/<slug>` for API tours, absolute paths preserved. This fixes the 18 Activities links that previously went to `/attractions/<tour-slug>`.
- The homepage “What to do” section now uses real tours loaded by `loadTours()` instead of three hardcoded cards (two of which pointed to a non-existent tour).
- Home “Where to stay” section was removed until real accommodation pages exist; accommodation cards no longer link to `#`.
- Meet in Zimbabwe venue/event cards and the “Plan Your Event” CTA now point to `/contact` instead of `#`.
- The non-functional “Explore Spot” affordance was removed.
- `npm run test:smoke` now crawls the sitemap plus discovered detail pages and fails on broken internal links or `href="#"`.

### 4. Rebuilt the mobile filter drawer (P0-4)

New shared component: `components/common/FilterDrawer.js`, used by both `/attractions` and `/tours`.

- `z-[200]`, above the fixed navbar.
- Backdrop tap closes; explicit close button; focus moved to the close button.
- Controls are controlled by `activeFilters`, so state survives close/reopen and stays in sync with filter pills.
- Sticky footer with “Clear all” and “Show N results”.
- Both listings' desktop filters also use controlled inputs; the old `checkboxRefs`/`defaultChecked` scheme is gone.
- Desktop filter groups start collapsed and the sidebar is internally scrollable.
- Rating filter now means “N+ stars”, not exact floor equality.
- Geolocation errors are shown when they occur.
- Pagination scrolls back to the results and announces the current page via `aria-current`.

### 5. Tour and experience cards

`components/tours/TourCards.js` and `components/common/ExperienceCard.js` were rebuilt:

- Price, duration, category/location and group size are always visible; hover only reveals secondary controls.
- Price is formatted with `Intl.NumberFormat`, with a “Price on request” fallback.
- The whole card is a single overlay link; carousel controls sit above it and no longer require hover to exist.
- Invalid card roles (`role="banner"`, `role="img"` hiding controls) and the inert `tabIndex=0` were removed.
- Videos get a neutral poster fallback instead of the white-paper texture.

### 6. Hero and media

- Hero video now uses a 1280px `q_auto` Cloudinary rendition instead of the 28 MB 4K original, with a poster.
- Video does not autoplay when the visitor prefers reduced motion or has Save-Data enabled.
- Added pause/play and slide indicator controls.
- The shared Meet in Zimbabwe hero slider got the same poster/compression/reduced-motion treatment.
- Homepage “What to do” cards now use tour images rather than autoplaying video.

### 7. Placeholder content and trust

- Removed the hardcoded “Free Wi-Fi / Airport Transfer / Photography / Local Snacks” amenity cards and the generic “Additional Information” claims from both detail pages.
- Removed the `example.com` icon URLs.
- Replaced white-paper texture images with the local topography asset or a real venue image.
- Added map fallbacks: if Mapbox is unavailable or the token is missing, users see the address and an “Open in Google Maps” link instead of a blank 400px block.
- Fixed “1 days” → “1 day”, “Reach out us” copy, and the duplicate itinerary number.
- Contact page now clears the fixed navbar and announces submit status via `aria-live`.

### 8. Navigation and semantics

- Navbar map wrappers have keys (no more React key warnings).
- `aria-current` is now `"page"` on the active section, with a yellow active state.
- Home “Where to go” is an `<h2>`.
- Search has an explicit accessible label per page, a short mobile placeholder, and platform detection in an effect (no hydration mismatch).
- Result counts are `aria-live="polite"`.
- Invalid card `role="banner"` usages removed.

## Verification

Run against the production build:

| Check | Result |
| --- | --- |
| `npm run lint` | ✅ no warnings or errors |
| `npm test` | ✅ 117/117 |
| `npm run build` | ✅ 69 static pages, no warnings |
| `npm run test:smoke` | ✅ 19 routes, **62 pages / 61 internal links, 0 broken** |
| `npm run test:a11y` | ✅ all checked routes |
| `npm run test:bundle` | ✅ largest page 211 KB (budget 230 KB) |
| `npm run check:legacy-links` | ✅ 92 source files, 0 legacy links |
| axe-core (WCAG 2.1 A/AA) on `/`, `/attractions`, `/tours`, `/contact`, `/terms`, a tour detail | ✅ **0 violations** |
| Console/page errors on key routes | ✅ no page errors, no hydration warnings, no key warnings |

Manual browser checks:

- `npm run dev` now returns 200 on `/`, `/attractions`, `/tours`, `/login`.
- Mobile 390×844: filter drawer opens, closes via X/backdrop/footer, and reopens with the selected checkbox still checked; result count matches.
- Mobile 390×844: tour cards show `1 day · $25 · City Tour` without hover; tapping the card image opens `/tours/harare-heritage-city-walk`.
- Contact and terms pages are readable with computed colours of `#fff`/`#e5e7eb` on `#121212`.

### Screenshot note

The review environment's image optimiser times out fetching Cloudinary/Unsplash images, so some media is blank in local screenshots. That is a sandbox networking artefact, not an application bug. Screenshots were used for local verification but are not committed to the repository.

## Deferred (Phase 1 and later)

These were identified in the review and are intentionally not part of Phase 0:

- Filter/sort state in the URL; saved searches; date/availability filters.
- Global header search with suggestions.
- Gallery lightbox, review submission, share/save, real availability calendar and payments.
- Destination, accommodation, events, news, culture and operator content (the eight `ComingSoon` routes remain, unlinked and noindexed).
- Account area, favourites/trip planner, multi-currency/language, cookie consent, FAQ/live chat.
- Playwright-based hydration test in CI (the static link guard is in place; a browser assertion still needs the dev dependency).
- Contact-form subject routing, map clustering and offline/PWA behaviour.

## How to verify

```bash
npm run check:legacy-links
npm run lint
npm test
npm run build
npm run test:smoke     # includes the internal-link crawl
npm run test:a11y
npm run test:bundle
```
