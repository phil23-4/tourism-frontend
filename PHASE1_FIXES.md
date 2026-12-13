# Phase 1 implementation notes

Phase 1 turns the repaired core journeys into a usable discovery and planning experience. This document records what changed, how it was verified and what remains.

## What was added

### 1. Shareable, URL-synced discovery

`/attractions` and `/tours` now encode filters, search, sort and page in the query string:

- `/attractions?category=Waterfall&region=<id>&rating=4&sort=-ratingsAverage&page=2&q=falls`
- `/tours?category=Safari&duration=1-3&price=0-1000&sort=price:asc&q=game`

Implementation: [`lib/listing-query.js`](lib/listing-query.js), plus hydration/sync effects in [`pages/attractions.js`](pages/attractions.js) and [`pages/tours.js`](pages/tours.js). The state is restored on load and after reload, and the URL updates with `router.replace` so filtering does not create dozens of history entries. `popstate` restores state for browser navigation.

The tours listing also gained a recompute effect: previously a URL-restored filter changed the checkbox state but not the results.

### 2. Global search

- New navbar search button and `⌘/Ctrl K` shortcut.
- Accessible combobox dialog with grouped suggestions: attractions, tours and destinations.
- `GET /api/search?q=` returns matches from a five-minute in-memory catalogue cache that is seeded from `content/snapshot.json`, so the first search is instant even when the API is cold.
- Deep links: selecting a result opens its detail page; “Search all attractions” opens `/attractions?q=…`.
- The listing search bar no longer owns `⌘K`; there is one global shortcut.
- Files: [`components/common/GlobalSearch.js`](components/common/GlobalSearch.js), [`components/common/SearchDialog.js`](components/common/SearchDialog.js), [`pages/api/search.js`](pages/api/search.js), [`lib/search.js`](lib/search.js).

The dialog is code-split with `next/dynamic`; it is not part of the initial JS for every page.

### 3. Gallery lightbox

- Clicking any gallery image opens a full-screen lightbox with previous/next buttons, arrow-key navigation, Escape to close, a counter and focus management.
- Wired into the main attraction gallery and both detail-page photo grids.
- Files: [`components/common/ImageLightbox.js`](components/common/ImageLightbox.js), [`components/common/PhotoGrid.js`](components/common/PhotoGrid.js), [`components/attractions/AttractionGallery.js`](components/attractions/AttractionGallery.js).

While wiring this up, the main gallery’s `aspect-h-2`/`aspect-w-3` classes were replaced with real arbitrary aspect ratios. Those plugin classes were never generated for this config, which gave the primary gallery image a zero-height container on detail pages.

### 4. Saved shortlist and sharing

- Every attraction and tour detail page now has **Save** and **Share** actions.
- Saves are stored in `localStorage` (no account required) and de-duplicated by type + URL.
- New `/saved` page lists saved items with remove actions, plus a link in the desktop and mobile navigation.
- Share uses the Web Share API where available and falls back to copying the URL, with a live-region confirmation.
- Files: [`lib/saved.js`](lib/saved.js), [`hooks/useSaved.js`](hooks/useSaved.js), [`components/common/SaveButton.js`](components/common/SaveButton.js), [`components/common/ShareButton.js`](components/common/ShareButton.js), [`pages/saved.js`](pages/saved.js).

### 5. Cookie consent

- A dismissible cookie notice with “Essential only” and “Accept all”.
- The choice is stored under `visit-zimbabwe:cookie-choice`.
- Error tracking and Web Vitals forwarding now respect the choice: with “Essential only” (or no choice), `captureException` logs locally but sends nothing to Sentry or a webhook.
- Files: [`components/common/CookieConsent.js`](components/common/CookieConsent.js), [`lib/consent.js`](lib/consent.js), [`lib/monitoring.js`](lib/monitoring.js).

## Verification

| Check | Result |
| --- | --- |
| `npm test` | ✅ 129/129 |
| `npm run lint` | ✅ no warnings/errors |
| `npm run build` | ✅ 70 static pages |
| `npm run test:smoke` | ✅ 20 routes, 63 pages, 62 internal links, 0 broken |
| `npm run test:a11y` | ✅ |
| `npm run test:bundle` | ✅ largest page 215.3 KB (budget 230 KB) |
| axe-core WCAG 2.1 A/AA | ✅ 0 violations on key pages, `/saved`, the search dialog and the lightbox |
| `npm run check:legacy-links` | ✅ 0 in 101 files |

Manual checks:

- `/attractions?category=Gallery` restores the Gallery filter on reload (1 result), and “Clear all” returns to the unfiltered URL.
- `/tours?category=Safari&sort=price:asc&q=game` restores the filter, sort and search (2 results).
- `⌘K` opens search; typing “hwange” and pressing Enter opens a Hwange detail page.
- Save on Victoria Falls appears on `/saved`; the item can be removed there.
- Gallery image opens the lightbox; arrow keys move between images; Escape closes.
- Cookie banner accepts once and stays hidden after reload; “Accept all” enables error/vitals delivery.

## Not included

- A server-backed account area (the API exposes only `/v1/users/me`; there are no saved/enquiry endpoints).
- Destination landing pages and accommodation content.
- Review submission, availability calendar and payments.
- Currency/language controls, live chat and a full FAQ.
- Nav dropdown keyboard refactor (hover-only submenus) — still open from the review.

## How to verify

```bash
npm run check:legacy-links
npm test
npm run build
npm run test:smoke
npm run test:a11y
npm run test:bundle
```
