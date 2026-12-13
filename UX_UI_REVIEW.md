# UX/UI Review — Visit Zimbabwe tourism frontend

**Reviewed:** 13 December 2026
**Scope:** all public pages, the attraction/tour discovery journeys, detail pages, forms, authentication, and the shared navigation/footer.
**Method:** source review of `pages/`, `components/`, `styles/` and `lib/`; a production build served with `next start`; desktop (1440×1000) and mobile (390×844) screenshots via Playwright; interaction tests for filters, pagination, search and the mobile menu; a crawl of every internal link reachable from the sitemap and detail pages; and computed colour/contrast checks on representative pages.

> **Phase 0 status (13 Dec 2026):** the P0 fixes in §2 and several related P1 items have since been implemented. See [PHASE0_FIXES.md](PHASE0_FIXES.md) for the change record and verification results. Phase 1 (URL-synced discovery, global search, gallery lightbox, saved items and cookie consent) is recorded in [PHASE1_FIXES.md](PHASE1_FIXES.md).

> **Screenshot note.** The sandbox's image optimiser timed out fetching Cloudinary/Unsplash images during capture, so several photos appear as dark or grey blocks in the screenshots. That is a local capture artefact, not a production image bug, and is not counted as a finding. The layout, contrast, overlap and behaviour findings below were verified independently from the DOM and computed styles.

---

## 1. Verdict

**The visual direction is strong, but the public experience is not release-quality yet.**

The brand (dark canvas, bold display headings, warm yellow accent, large imagery) is coherent, the legal content is real, and the security/API hardening from the production-readiness work is visible. However, four classes of defects currently outweigh the design work:

1. **The app cannot be developed locally at all** — every route returns HTTP 500 in `next dev`, and every page fails React hydration in production because of invalid nested `<Link><a>` markup.
2. **The theme is only half-dark.** On a light-mode OS (the default for many users), large amounts of text are black or dark grey on a near-black background. This is measured, not aesthetic: labels at **1.21:1**, legal text at **1.82:1**, pagination at **1.86:1**.
3. **The content graph is broken.** A crawl found **20 unique internal links returning 404**, including the tour cards on *every* attraction detail page, plus two homepage cards. Accommodation and conference-venue CTAs are dead `#` links.
4. **The mobile filter drawer is unusable.** Its close button is physically covered by the fixed navbar, and its checkbox state resets every time it is reopened.

### Scorecard

| Area | Grade | Summary |
| --- | --- | --- |
| Visual design | **B** | Strong art direction and typography, undermined by inconsistent surfaces and contrast. |
| Navigation & IA | **C** | Duplicated labels, no active state, hover-only desktop menus, no global search. |
| Discovery (search/filter/sort) | **C−** | Full catalogue is loaded, but controls are tall, stateful-only, and buggy; prices hidden on tour cards. |
| Detail pages | **C** | Good editorial layout, but fake amenities, broken related-tour links, no gallery/lightbox, map has no fallback. |
| Conversion forms | **C** | Functionally solid and well-validated server-side; labels are unreadable and post-submit feedback is weak. |
| Mobile experience | **D+** | Hero overlap, filter drawer blocked by the navbar, no prices on tour cards, clipped search placeholder. |
| Accessibility | **D** | Systemic contrast failures, misleading landmarks, autoplay video without captions, map-only location. |
| Content completeness | **D** | 8 orphaned "coming soon" pages; no destination, accommodation, event, news or operator content. |
| Performance | **C−** | A 28 MB 4K hero video plus multiple autoplaying card videos; no posters. |
| Trust & content accuracy | **D** | Fake amenities and generic safety notes presented as fact; placeholder imagery and dead CTAs. |

### The six things to fix before anything else

| # | Issue | Why it blocks release | Effort |
| --- | --- | --- | --- |
| 1 | Remove nested `<Link><a>` everywhere | Dev server 500s; production hydration fails on every page; invalid HTML | S–M (mechanical, ~18 files) |
| 2 | Give the dark theme real text colours | Legal pages, form labels and pagination are unreadable on light-mode OSes | M |
| 3 | Fix the 20 broken internal links and dead CTAs | Users hit 404s from the homepage and from every attraction page | S |
| 4 | Repair the mobile filter drawer | Filters cannot be closed or trusted on mobile | S–M |
| 5 | Show price/duration on tour cards at all times | The primary decision data is hover-only and absent on touch | S |
| 6 | Remove or replace placeholder content | Fake amenities, dead hotel links and paper-texture images destroy trust | M |

---

## 2. Release blockers (P0)

### P0-1 — Every page 500s in development, and every page fails hydration in production

**Evidence**

- `npm run dev` → `GET / 500` with `Error: Invalid <Link> with <a> child. Please remove <a> or use <Link legacyBehavior>.`
- The production HTML for `/attractions` contains **42** directly nested anchor pairs (`<a …><a …>`).
- Playwright logs `Minified React error #418` (hydration mismatch) on every route tested: `/`, `/attractions`, `/tours`, attraction and tour details, `/contact`, `/about`, `/terms`, `/login`, `/404`.

The pattern is used across the navbar, footer, hero, cards and auth pages — e.g. [nav.js](components/common/Navbar/nav.js), [footer.js](components/common/Footer/footer.js), [HeroHeader.js](components/home/HeroHeader.js). Next.js 15 renders `<Link>` as an `<a>` itself, so the inner `<a>` is invalid. In development Next throws; in production the browser re-parents the nested anchors and React fails hydration.

**Why it matters**

- No one can run the project locally without editing source.
- Client-side navigation and event handling rely on hydration recovery, not a clean hydrate.
- Invalid anchor nesting is also an accessibility and SEO problem.

**Fix**

- Replace every `<Link href=…><a className=…>…</a></Link>` with `<Link href=… className=…>…</Link>` (Next 13+ API), or add `legacyBehavior` as a short-term stopgap.
- Add a Playwright smoke assertion that fails on `pageerror` and on console errors, and run one route through `next dev` in CI.
- Re-test the dev server after the sweep; the current smoke/a11y checks run only against the production build and therefore missed this entirely.

**Effort:** 2–4 hours for the sweep plus one day of regression testing.

---

### P0-2 — The dark theme is not applied consistently; large parts of the UI are unreadable

**Root cause.** The site paints a permanent dark canvas (`bg-dark`, `#121212`) but does not define a `dark` class, a `color-scheme`, or base body colours. `tailwind.config.js` does not set `darkMode`, so Tailwind falls back to `media`: all `dark:` utilities only apply when the visitor's OS is in dark mode. Many components use *only* `dark:` variants or light-mode defaults.

**Measured contrast (light-mode OS, which is the common case):**

| Element | Foreground / background | Ratio | Required |
| --- | --- | --- | --- |
| Booking form labels (“Full name”, “Email address”) | `#000000` on `#1a1a1a` | **1.21:1** | 4.5:1 |
| Contact page labels | `#616161` on `#121212` | **3.02:1** | 4.5:1 |
| Legal prose body | `#374151` on `#121212` | **1.82:1** | 4.5:1 |
| Legal section headings | `#111827` on `#121212` | **1.06:1** | 3:1 |
| Pagination page / Next | `#424242` on `#121212` | **1.86:1** | 4.5:1 |
| Footer newsletter typed text | `#212121` on ~`#2a2a2a` | **1.12:1** | 4.5:1 |
| Login “Sign in” button | `#ffffff` on `#ca8a04` | **2.94:1** | 3:1 / 4.5:1 |

**Visual evidence**

*Screenshot: Contact page: heading sits under the fixed navbar, labels nearly invisible on dark*

*Screenshot: Terms page: body copy and section headings are dark on a near-black background*

*Screenshot: Tour booking form: labels are black on a dark card*

**Affected files (non-exhaustive)**

- [BookingInquiryForm.js](components/tours/BookingInquiryForm.js#L6) — `labelClass = '… dark:text-white'` only.
- [contact.js](pages/contact.js#L52) — labels `text-gray-700`; location/hours inherit black.
- [terms.js](pages/terms.js#L9), [privacy.js](pages/privacy.js), [cookies.js](pages/cookies.js) — `prose dark:prose-invert`.
- [NewsletterForm.js](components/common/NewsletterForm.js#L46) — footer input `text-gray-900` on a dark field.
- [InformationCard.js](components/tours/InformationCard.js) and [Review.js](components/attractions/Reviews/Review.js) — white cards on a dark page; only `dark:` variants would fix them.
- [Pagination.js](components/Pagination.js) — `text-gray-800` with `dark:text-white` (never activates on light-mode OS).

**Fix**

- Choose one strategy and enforce it:
  - **Recommended:** set `darkMode: 'class'`, add `className="dark"` to `<Html>` in [_document.js](pages/_document.js), and add `body { background: #121212; color: #e5e7eb; color-scheme: dark; }` in [global.css](styles/global.css). Audit every `bg-white` surface inside dark sections.
  - Or remove the `dark:` variants entirely and make the dark theme explicit (semantic tokens).
- Replace `dark:`-only labels with `text-gray-100`/`text-gray-200` and white card surfaces with `bg-neutral-900`.
- Change the login/signup primary button to black text on yellow (the brand already does this elsewhere).
- Add `axe-core` contrast checks to `scripts/a11y-check.mjs`; the current checks only cover titles, headings, alt text and named controls.

**Effort:** 1–2 days including a full visual regression pass.

---

### P0-3 — Twenty internal links return 404; several prominent CTAs are dead

A crawl of the sitemap plus every linked attraction/tour detail page found **20 unique 404s**:

| Source | Broken target | Occurrences |
| --- | --- | --- |
| Homepage “What to do” cards | `/tours/the-mountain-climber`, `/tours/the-sea-explorer` | 2 |
| Attraction detail pages (Activities sidebar) | `/attractions/<tour-slug>` instead of `/tours/<tour-slug>` | 18 unique links |

The attraction links come from [ExperienceCard.js](components/common/ExperienceCard.js#L243) using `href={experience.slug}` while the API slug is a bare value. On `/attractions/victoria-falls` the rendered href becomes `/attractions/victoria-falls-rainforest-walk`, which is a 404. This breaks the most natural journey on the site: browse an attraction → choose a nearby activity → dead end.

The homepage’s three “What to do” cards are hardcoded with placeholder slugs in [ExperienceSection.js](components/home/ExperienceSection.js#L34). Two of them point to the same non-existent tour.

**Dead CTAs (no navigation at all):**

- “Where to stay” — 4 hotel cards plus “Explore Accommodations” link to `#` / `/#` in [AccomodationSection.js](components/home/AccomodationSection.js#L12). There is no accommodation route in the app.
- “Meet in Zimbabwe” — conference/exhibition venue cards and event cards use `href: '#'` in [meet-in-zim.js](pages/meet-in-zim.js#L84); the “Plan Your Event” hero CTA is also `#`.
- Attraction “Highlight Spots” — the “Explore Spot” row has `cursor-pointer` but is not a link or button.

**Evidence**

*Screenshot: Attraction detail: “Explore Experience” cards navigate to 404s*

**Fix**

- Prefix API tour links with `/tours/` inside `ExperienceCard` (or pass a fully constructed `href`).
- Replace hardcoded homepage experiences with API tours, or delete the section until real data exists.
- Hide accommodation and venue sections until destination pages exist, or point them to a real listing/contact flow.
- Add a link checker to CI (`lychee`, `linkinator`, or a custom script similar to the one used for this review) and assert no `href="#"`.

**Effort:** 0.5 day for links; 1–2 weeks for the missing destination/accommodation content.

---

### P0-4 — The mobile filter drawer cannot be closed and forgets its state

**Evidence**

- The drawer is `z-50`; the fixed navbar is `z-[100]`. The close button at `y=16–56 px` is under the 64 px navbar.
- `document.elementFromPoint()` at the close button’s centre returns the navbar’s hamburger SVG, not the button. Tapping the close area opens the mobile menu instead.
- A backdrop tap does **not** dismiss it either: the full-screen flex wrapper inside the dialog consumes the click. Only the Escape key closes it, which a touch user does not have.
- The drawer has no “Apply” or “Show N results” footer; filters apply immediately and the drawer stays open.
- The checkboxes use `defaultChecked={option.checked}` where `option.checked` is always `false`. After applying “Category: Gallery” (result count drops to 1) and reopening, every checkbox renders unchecked while the filter is still active — verified in the browser.
- Desktop pill removal has the same desync: removing a filter pill updates the filter but leaves the checkbox visually checked (verified: count returns to 23, checkbox stays checked). The opposite can also occur from re-opened mobile state.

*Screenshot: Mobile filter drawer: header/close button hidden behind the site navbar*

**Fix**

- Raise the dialog above the navbar (`z-[200]`), or hide/shift the navbar while the drawer is open.
- Make backdrop taps close the drawer, and keep the close button reachable with a mobile-sized tap target outside the navbar area.
- Use controlled checkbox state derived from `activeFilters` on both desktop and mobile.
- Add a sticky footer: “Clear all” + “Show N results”, with `aria-live` result count.
- Lock body scroll and trap focus (Headless UI `Dialog` with `initialFocus`).
- Do the same state cleanup for the desktop filter panel.

**Effort:** 0.5–1 day.

---

## 3. High-priority UX issues (P1)

### 3.1 Homepage and hero

- **No search/planning widget above the fold.** The primary actions are “Explore Tours” and “Plan Your Trip”, but the latter goes to the contact form. There is no destination/date/guest search anywhere in the header, which is the expected entry point for a tourism site.
- **The carousel is not really a carousel.** Slide titles/subtitles in [HeroCarousel.js](components/home/HeroCarousel.js) are never rendered; there are no controls, indicators, pause button or keyboard handling. It auto-advances every 15 s.
- **28 MB autoplay hero video.** The first slide is a 4K MP4 of **28.1 MB**, with no `poster`; the page also autoplays video inside each “What to do” card (one is 8.4 MB). That is a very large mobile data hit and a slow LCP; the black first paint is visible until the video decodes. `prefers-reduced-motion` is honoured for Framer Motion but not for video.
- **Mobile overlap.** The fixed right-edge social icons overlap the hero paragraph on a 390 px viewport.
- **Duplicate newsletter.** The homepage renders `NewsletterSection` and the footer newsletter form; two different forms with the same purpose on one page.
- **Section headings are `<p>` elements.** “Where to go / What to do / Where to stay” are paragraphs styled as headings; card titles then use `<h3>`/`<h2>`, skipping heading levels.
- **Placeholder/incorrect content.** The investment carousel uses a white paper texture image for every slide; meeting content includes dead links; “What to do” cards contain invented prices/durations/locations (e.g. the Boma is listed as “Great Zimbabwe”, and “Advenure” is misspelled).

*Screenshot: Homepage above the fold*

*Screenshot: Homepage “What to do” and “Where to stay”: media cards with hover-only information and a blank third card*

### 3.2 Discovery: listings, search, filters, cards, pagination

**Tour cards hide the information people need.** In [TourCards.js](components/tours/TourCards.js#L211) price, duration and category only render when `isHovered` is true. On touch devices `isHovered` is false, so mobile users never see the price. The whole card is not clickable either; only the “Explore” row (262×40) is a link. The card is 350 px tall, focusable via `tabIndex=0`, and does nothing on Enter.

*Screenshot: Tours listing: no price or duration is visible on any card*

**Filter panel is too tall to use.** The desktop filter form is **1,443 px** tall with every disclosure open. On a 1,000 px viewport, “Rating” and “Distance” sit far below the fold; on a 900 px screen the form begins at `y=612`. It is not internally scrollable, so users must scroll the whole page and lose their place in the results.

**Filter logic issues:**

- Removing a pill leaves the checkbox checked (verified).
- Rating filter uses exact equality: `Math.floor(ratingsAverage) === 4` excludes 5-star attractions; “4 Stars” should mean “4 and up”.
- The geolocation error message is unreachable: it renders only when `isLocationSet && locationError`, but `isLocationSet` is set to `false` on error ([attractions.js](pages/attractions.js#L1035)).
- Filters/sort are not reflected in the URL (except the one-way `?destination=` deep link), so results cannot be shared, bookmarked or restored with Back.
- Sort is not persisted across page loads; the mobile sort control is an unlabelled chevron.
- Pagination does not scroll back to the results. Clicking Next at the bottom of page 1 leaves the viewport at the footer while the new cards render above.
- Pagination numbers and Next/Previous are `1.86:1` contrast on desktop (see P0-2).
- Search is substring-only with no suggestions, typo tolerance or result highlighting; the tours page uses `aria-label="Search attractions"`; the mobile placeholder is clipped (“Search attractions by name, cat”). The `⌘/Ctrl K` hint renders from `window.navigator.platform` during render, which itself is a hydration risk.

**Missing discovery affordances:** no map/list toggle on tours, no sort by distance despite the geolocation feature, no “Most Popular” based on a real popularity signal (it sorts by rating), no date/availability filter, no difficulty filter despite the data being present, no compare, no saved items.

### 3.3 Detail pages

**Attraction detail**

- **Broken tour links** from the Activities sidebar (18 tour links across the attraction detail pages).
- **Fake amenities:** “Free Cancellation”, “Free Wi-Fi”, “Airport Transfer”, “Photography”, “Local Snacks”, “Guided Tours” are the same hardcoded six on every attraction and every tour ([AttractionDetails.js](components/attractions/AttractionDetails.js#L15), [TourDetails.js](components/tours/TourDetails.js#L14)). Five of the six icons point at `https://example.com/iconN.png`; the rendering component ignores `icon` anyway and shows a question-mark icon on every card.
- **Fake additional information:** the same “minimum age 6–50”, “no heart problems”, “moderate fitness” notes on every attraction and tour, including a rainforest walk and a museum.
- **Map has no fallback.** If Mapbox fails or `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` is unset, the “Location” section is an empty 400 px block. There is no address fallback, “Open in Google Maps” link, loading/error message, or accessible text alternative ([AttractionMapSection.js](components/attractions/AttractionMapSection.js)).
- **Gallery has no lightbox/zoom**, no image counter, and no “view all photos” action.
- **“Explore Spot”** looks interactive (`cursor-pointer`, arrow, hover colour) but is not a link/button.
- Rating counts are inconsistent between the card (`ratingsQuantity`) and the header (`reviews.length`).

**Tour detail**

- “1 days” grammar; “Reach out us…” copy; “From $40 / Person”.
- Booking form labels are effectively invisible (1.21:1); no availability calendar, start time, pickup point, traveller breakdown (adults/children), total price, consent/terms checkbox or privacy link.
- No inclusions/exclusions, cancellation policy, what-to-bring, or departure info beyond a generic paragraph.
- Reviews are read-only; no “Write a review” CTA, rating breakdown or sort/filter. Review cards are white in a dark page.
- “Schedule a Tour” suggests a booking, while the form only sends an email inquiry. The disclaimer is good, but the primary button “Check Tour Availability” over-promises.

*Screenshot: Attraction detail: hardcoded white amenity cards with “?” icons and dead “Explore Spot” affordances*

### 3.4 Forms, contact and authentication

**Contact page** ([contact.js](pages/contact.js))

- The page is built on [PageTemplate.js](components/common/PageTemplate/PageTemplate.js), which applies only `py-10`. Because the navbar is fixed and the page has no hero, the “Contact Us” heading starts behind the navbar and is clipped.
- Form labels are `text-gray-700` on `#121212` (3.02:1); the office address, email, phone and opening hours inherit black and are nearly invisible.
- No live-region status for success/error; no per-field inline errors; no privacy consent; no department/subject choices; no WhatsApp/emergency contact; no map.
- On success, the only feedback is a green sentence with no next step.

**Newsletter**

- Footer input uses `text-gray-900` on a dark translucent field: typed email is invisible (1.12:1). It is present on every page.
- Two newsletter forms on the homepage; neither links to the privacy policy or explains double opt-in.
- No loading spinner beyond the button label; success message is below the field and may be missed.

**Authentication** ([login.js](pages/login.js), [signup.js](pages/signup.js))

- “Sign in with Google” and “Sign up with Google” buttons have no handler — they are dead controls.
- “Remember me” is a checkbox with no wiring.
- Auth pages are light-grey/white while the rest of the site is dark; no logo, no navbar, no footer, no “back to site” link.
- The primary button uses white text on yellow-600 (2.94:1).
- No password visibility toggle, no inline validation, no requirement list before submit.
- There is no account area at all: after signing in the navbar shows a username and “Sign out”, and nothing else. No profile, saved trips, enquiries, or reviews.
- [forgot-password.js](pages/forgot-password.js) renders both success and failure messages in green — an error is presented as success. No loading state, no resend guidance.

*Screenshot: Login: off-brand light surface, no logo/navigation, dead Google button, low-contrast primary button*

### 3.5 Navigation and information architecture

- The desktop nav repeats itself: “Explore” dropdown + “Attractions”, “Investment” dropdown + “Tours”, “About” dropdown + “Contact”, plus a “Contact us” button. Three of these lead to the same places.
- Desktop dropdowns are hover-only (`md:[--trigger:hover]`); keyboard users cannot open submenus, and there is no click trigger on touch laptops.
- `aria-current={page.href}` is invalid on every nav item ([nav.js](components/common/Navbar/nav.js)). It marks all items with a path string rather than `"page"`, and there is no visual active state.
- The mobile menu is a long undifferentiated list, repeating “Attractions / Tours / Contact” after the grouped links. Sign-in is at the very bottom, below the fold on a 844 px screen.
- No global search, no language/currency selector, no account shortcut, no phone/WhatsApp.
- Footer lacks an accessibility statement, a sitemap link and emergency/contact information; heading levels start at `<h4>`.
- `About`, `Explore`, `Investment` dropdown labels duplicate their first child (“About > About”, “Explore > Discover”).

*Screenshot: Mobile menu: long list, duplicated destinations, no search*

### 3.6 Mobile layout bugs

- Hero paragraph is overlapped by the social icon rail ([SocialIcons.js](components/common/SocialIcons.js)).
- Mobile hero headline (5xl) consumes most of the viewport; “Scroll to explore” is barely visible below the two stacked CTAs.
- Attractions hero text/logo overlap: the fixed transparent navbar sits over the hero, and the broken-image alt text (“Zimbabwe Attractions”) renders behind the logo in the screenshot.
- Search placeholder is clipped at 390 px.
- Filters drawer close button blocked (P0-4).
- Tour cards show no price (P1).
- Footer columns collapse to a long stack; newsletter field is narrow and its typed text is invisible.

*Screenshot: Mobile hero: social icons overlap the paragraph*

---

## 4. Accessibility review

What already works: skip link, visible focus ring, labelled icon buttons, `sr-only` star ratings, form labels wired to inputs, live-region on newsletter/booking status, reduced-motion for Framer animations, alt text on images (0 missing on the homepage), and a self-contained 404/500.

Remaining gaps:

| Issue | Detail |
| --- | --- |
| Contrast | Six failures measured in P0-2, including body copy on the legal pages. |
| Landmarks | `role="banner"` is used on every card tag ([ImageOverlayCard.js](components/home/cards/ImageOverlayCard.js#L29), [ExperienceCard.js](components/common/ExperienceCard.js#L69), [TourCards.js](components/tours/TourCards.js#L63)). `banner` is a page-level landmark; multiple copies confuse screen-reader navigation. |
| Content hidden from AT | Slide containers use `role="img"` with an `aria-label`, which makes their children (the mute button) presentational. |
| Media | Autoplaying video with no pause control, no captions (empty `<track kind="captions" />`), no audio description. |
| Map | Location is map-only; the Mapbox canvas has no accessible address or “open in maps” fallback. |
| Keyboard | Hover-only dropdowns; mobile menu has no focus trap or Escape handling; tour cards are focusable but inert; dead “Explore Spot” affordance. |
| Pagination | Current page has no `aria-current="page"`; page numbers are not buttons; contrast fails. |
| Semantics | Multiple `h3`/`h2` levels with no `h2` on homepage sections; footer starts at `h4`; `aria-current` is set to a URL. |
| Forms | Error messages in login/signup are permanently `hidden` and referenced by `aria-describedby`; contact errors are not announced; no `aria-invalid` on contact fields. |
| Search | Wrong accessible name on the tours page; no result-count announcement. |

Recommendation: add `@axe-core/playwright` to the existing `scripts/a11y-check.mjs`, with critical pages in both light and dark OS emulation. The current script checks metadata/heading/image basics only, which is why none of the above was caught.

---

## 5. Missing features

These are gaps relative to what visitors expect from a national tourism platform, not necessarily bugs in the current scope. Priority reflects conversion and trust impact.

| Feature | Why it matters | Priority | Effort |
| --- | --- | --- | --- |
| **Site-wide search** in the header (destinations, attractions, tours, articles) with suggestions | The only search today is inside each listing page; there is no way to start with an intent like “Victoria Falls family trip”. | P1 | M |
| **Destination landing pages** (`/destinations/victoria-falls`, Hwange, Great Zimbabwe, etc.) | Cards currently jump to a filtered attraction list. Destination hubs are the backbone of tourism SEO and trip planning. | P1 | M |
| **Accommodation content and detail pages** | The homepage advertises four lodges with dead links; there is no accommodation listing, filters, map, price or booking path. | P1 | M–L |
| **Trip planner / favourites / shareable shortlist** | No way to save attractions or tours or build an itinerary; users must keep notes elsewhere. | P1 | L |
| **Real availability & booking flow** | Tour pages collect an email inquiry only. If revenue is a goal, a calendar, price calculation and payment/booking partner integration are required. | P1 (business-dependent) | XL |
| **Account area** | Login exists but leads nowhere: no profile, saved items, enquiry history, reviews or preferences. | P1 | M |
| **Write a review / rating submission** | Reviews are read-only and seeded with “2 reviews” on every card; no way to contribute. | P2 | M |
| **Events calendar** | `/events` is an orphaned “coming soon” page; festivals and the carnival are shown on the homepage but not navigable. | P1 | M |
| **News / travel blog** | `/news` and `/travel-tips` are “coming soon” and unlinked; no fresh content for SEO or email. | P2 | M |
| **Culture hub** | `/culture` is a stub despite culture being a main nav theme and homepage pillar. | P2 | M |
| **Operators / guides directory** | `/operators` is a stub; guide info exists only inside a tour sidebar with no verification or contact path. | P2 | L |
| **Map-based discovery** | Attraction and tour maps are detail-page widgets only; no “explore on a map” view, no clustering, no nearby search. | P2 | L |
| **Photo lightbox / full-screen gallery** | Detail galleries are static grids; no zoom, swipe or counter. | P2 | S |
| **Multi-currency and language selector** | Prices are USD-only and the site is English-only, although Zimbabwe has 16 official languages and international visitors expect currency context. | P2 | M |
| **FAQ / help centre and live chat or WhatsApp** | No self-service answers or instant contact channel; only a form and phone number. | P2 | S–M |
| **Cookie consent / preference centre** | Legal pages describe cookies, but no consent banner or preference control is shown before analytics/Sentry loads. | P1 (compliance) | S |
| **Social sharing and save buttons on detail pages** | No share sheet, copy link or save action on the content users are most likely to share. | P2 | S |
| **Live weather / best-time widget** | The weather page is a static seasonal guide; no current conditions or monthly averages per destination. | P3 | S |
| **Tour comparison** | No side-by-side comparison of price, duration, group size and inclusions. | P3 | M |
| **Accessibility statement** | Legal set covers privacy/terms/cookies but not accessibility or a contact channel for access issues. | P3 | S |
| **Deals/offers** | Newsletter promises “exclusive offers”, but no offers exist. | P3 | M |

The eight orphaned routes — [culture.js](pages/culture.js), [events.js](pages/events.js), [investment.js](pages/investment.js), [news.js](pages/news.js), [operators.js](pages/operators.js), [sustainability.js](pages/sustainability.js), [travel-tips.js](pages/travel-tips.js), [zimbho.js](pages/zimbho.js) — have **zero inbound links** from anywhere in the app. They are built, de-indexed and unreachable. Either ship them or remove them from the build to keep the sitemap and maintenance surface honest.

---

## 6. What works well

- **Art direction.** The dark/yellow identity, oversized display type and full-bleed imagery are distinctive and suitable for a tourism brand.
- **Resilient content layer.** API-with-snapshot fallback, empty-catalogue build guard, and ISR are thoughtfully done ([data.js](lib/data.js)).
- **Security and forms plumbing.** HttpOnly session BFF, origin checks, rate limits, honeypots, validation, and clear “no payment taken” copy on inquiries are stronger than most sites at this stage.
- **Legal content.** Privacy, terms and cookies are substantive and readable in structure — once the contrast is fixed.
- **Error handling.** 404 and 500 pages are self-contained, branded and actionable; the error boundary is a nice touch.
- **Baseline accessibility.** Skip link, focus rings, labelled inputs, live regions, reduced-motion support and alt text are all in place.
- **Mobile menu structure** (grouped by theme with a sticky header) is a good foundation; it needs focus management and less duplication.
- **SEO plumbing.** Canonicals, Open Graph, structured data, sitemap, robots and noindexed stubs are correctly set up.
- **Empty states.** “No attractions found” and “No tours available” states are clear and actionable.

---

## 7. Recommended roadmap

### Phase 0 — Stop the bleeding (2–4 days)

1. Remove nested `<Link><a>` (P0-1) and verify `next dev` plus hydration on every route.
2. Apply the theme fix and correct all measured contrast failures (P0-2).
3. Fix the 20 broken links and remove/disable dead `#` CTAs (P0-3).
4. Rebuild the mobile filter drawer: z-index, controlled state, apply/count footer (P0-4).
5. Add Playwright assertions for page errors, broken links and axe violations to CI.

### Phase 1 — Make the core journeys good (1–2 weeks)

1. Tour cards: always show price/duration/group size; make the whole card a link; remove hover-only reveal.
2. Filter panel: collapse to “Category / Region / Price / More filters”; make it internally scrollable; sync URL; fix pill/checkbox state; rating “4+”; surface geolocation errors; scroll to results on page change.
3. Contact page: add hero/top padding; labels and body colours; field-level errors and live status; consent line.
4. Auth: implement or remove Google; wire Remember me; add “Back to site”; add an account page with profile/enquiries; fix forgot-password status colour.
5. Hero: poster image, compressed 1080p video (or a static image on small screens/save-data), controls, pause, captions, reduced-motion fallback; remove duplicate newsletter from the hash route or footer.
6. Footer newsletter: white input text; consent link; one form per page.

### Phase 2 — Content architecture and trust (2–4 weeks)

1. Destination pages and destination cards that go to them.
2. Accommodation section backed by real listings/detail pages.
3. Replace hardcoded amenities/additional information with API fields; remove fake claims now.
4. Attraction gallery lightbox, map fallback/address link, share/save.
5. Reviews: submission flow, rating breakdown, empty-state copy.
6. Ship or remove the eight stub pages; add Events/News to the nav/footer when real.

### Phase 3 — Growth features (next quarter)

Global search with suggestions, trip planner/favourites, availability calendar + booking, operator directory, map discovery, multi-currency/language, FAQ/live chat, cookie consent, comparison.

---

## 8. Issue log

| ID | Sev. | Area | Finding | Evidence / location | Fix |
| --- | --- | --- | --- | --- | --- |
| UX-01 | P0 | Build | Dev server 500s on every page | `Invalid <Link> with <a> child` | Remove inner `<a>` or use `legacyBehavior` |
| UX-02 | P0 | Hydration | React #418 on every route | Playwright `pageerror`; 42 nested anchors in `/attractions` HTML | Same as UX-01 |
| UX-03 | P0 | Theme | Black-on-dark labels, prose, pagination | 1.21–3.02:1 measured | `darkMode: 'class'` + base body colours; audit surfaces |
| UX-04 | P0 | Links | 20 unique 404s | Homepage cards + every attraction Activities card | Prefix tour slug; replace hardcoded slugs; CI link check |
| UX-05 | P0 | Mobile | Filter close button under navbar | `z-50` vs `z-[100]`; elementFromPoint returns navbar | Raise dialog above nav |
| UX-06 | P0 | Filters | State desync / reset | `defaultChecked` + refs; pill removal leaves checked | Controlled state from `activeFilters` |
| UX-07 | P1 | Cards | Price/duration hover-only | [TourCards.js](components/tours/TourCards.js#L211) | Always render; whole card link |
| UX-08 | P1 | Filters | 1,443 px filter panel; all groups open | [attractions.js](pages/attractions.js#L676) | Collapse groups, internal scroll, “More filters” |
| UX-09 | P1 | Filters | Rating exact-match, geolocation error hidden | `Math.floor(...) === n`; `isLocationSet && locationError` | `>= n`; show errors independently |
| UX-10 | P1 | Pagination | No scroll to results; 1.86:1 contrast | `handlePageChange`; measured | Scroll to results, fix colours, add `aria-current` |
| UX-11 | P1 | Search | Wrong aria-label, clipped placeholder, no suggestions | [SearchBar.js](components/common/SearchBar.js) | Correct label, shorter placeholder, autocomplete |
| UX-12 | P1 | Media | 28 MB 4K autoplay hero; no poster; cards autoplay | Cloudinary `content-length: 28,131,938` | 1080p/webm, poster, save-data fallback, controls |
| UX-13 | P1 | Mobile | Social icons overlap hero copy | [SocialIcons.js](components/common/SocialIcons.js) | Hide below `lg` or move into content flow |
| UX-14 | P1 | Contact | Page starts under fixed navbar | [PageTemplate.js](components/common/PageTemplate/PageTemplate.js) | Add `pt-24` or a hero |
| UX-15 | P1 | Content | Fake amenities and safety notes on all details | Example.com icons; identical six cards | Remove until real API data exists |
| UX-16 | P1 | Content | Dead accommodation/venue CTAs | `href: '#'` in home and Meet in Zim | Hide sections or create real pages |
| UX-17 | P1 | Forms | Footer newsletter typed text invisible | `text-gray-900` on dark field | `text-white` |
| UX-18 | P1 | Auth | Dead Google buttons; no account area | [login.js](pages/login.js), [signup.js](pages/signup.js) | Implement/remove; add account route |
| UX-19 | P1 | Auth | Forgot-password errors shown in green | [forgot-password.js](pages/forgot-password.js) | Separate error/success styles |
| UX-20 | P1 | Legal | Prose content invisible | 1.82:1 body, 1.06:1 headings | `prose-invert` unconditionally or explicit colours |
| UX-21 | P2 | Detail | Gallery lacks lightbox; map has no fallback | Static grid; `return null` without coords | Add lightbox and address fallback |
| UX-22 | P2 | A11y | `role="banner"` on cards; `role="img"` hides controls | Card components | Use plain divs / remove role |
| UX-23 | P2 | A11y | Hover-only dropdowns; no focus trap | [nav.js](components/common/Navbar/nav.js) | Click + keyboard triggers; focus trap |
| UX-24 | P2 | Nav | `aria-current` set to URL; no active state | Nav items | `aria-current="page"` when matching |
| UX-25 | P2 | Content | 8 orphaned “coming soon” pages | `pages/*.js` with no inbound links | Ship or remove |
| UX-26 | P2 | Home | Duplicate newsletter; placeholder investment/meeting imagery | Home sections | Remove duplicate; replace placeholders |
| UX-27 | P3 | Copy | “1 days”, “Advenure”, “Accomodations”, “Reach out us” | Multiple | Copy edit sweep |

---

## 9. Suggested acceptance criteria for the next release

- [ ] `npm run dev` renders `/`, `/attractions`, `/tours`, a detail page, `/contact`, `/login` with no console errors and no hydration warnings.
- [ ] A crawl of the sitemap finds zero 4xx internal links and zero `href="#"` links in primary journeys.
- [ ] axe-core reports zero critical/serious violations on the six key pages in both light and dark OS emulation.
- [ ] On a 390 px viewport: filters can be opened, changed, reopened with state intact, and closed; tour cards show price; the hero has no overlapping controls.
- [ ] Every form label and legal paragraph meets 4.5:1 against its actual background.
- [ ] Lighthouse mobile performance on the homepage is not dominated by autoplaying video (poster + compressed source).
- [ ] A smoke test fails if a new page emits a `pageerror` or a broken internal link.
