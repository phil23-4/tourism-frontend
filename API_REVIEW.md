# Frontend ↔ API contract review

**Repo reviewed:** `phil23-4/tourism-frontend` (working tree at `a15fb4e`)
**API reviewed:** `phil23-4/api-tourism` at `837b6b2` (2026-12-12), live at `https://api-tourism.onrender.com`
**Method:** static tracing of every `fetch`/API consumer, then live probes of the deployed API and the deployed frontend (`https://toursism-frontend.vercel.app`). All HTTP codes below were observed, not assumed.

> **Status:** the P0 findings below have been fixed in the working tree and verified with a production build — see [Implementation status](#implementation-status--p0-fixes-applied) at the end. P1/P2 items remain.

---

## Verdict

**No — the frontend does not implement the API correctly.**

- 4 of the 5 core integration paths are broken against the real response payloads (destinations, geosearch, pagination, auth-after-register).
- Both detail page types (`/attractions/[slug]`, `/tours/[slug]`) return **HTTP 500** in production.
- Even the calls that are shaped correctly are **blocked by CORS** from the production frontend origin, so login/signup/geolocation cannot work in the browser at all.

The problems are of three kinds:

| Kind | Count | Examples |
| --- | --- | --- |
| Wrong response envelope / field name | 5 | `data.results` vs `data.destinations.results`, `data.data.attractions` vs `data.attraction` |
| Wrong request (URL, param format, filter values) | 4 | `/v1/attractions-within/...` (404), `sortBy=-price` (400), category `Water Falls` (0 results) |
| Data-shape assumptions that crash or blank the UI | 6 | `images[1]`, `ui-avatars.com`, `tour.type`, `_id`, `price + priceDiscount` |
| Deployment/config gap | 1 | API CORS allow-list excludes the frontend origin |

---

## Evidence collected (live)

### Frontend (production)

| Route | HTTP | Note |
| --- | --- | --- |
| `/` | 200 | static, no API |
| `/attractions` | 200 | 10 items rendered, `destinations: []` in `__NEXT_DATA__` |
| `/tours` | 200 | 10 items rendered |
| `/attractions/victoria-falls` | **500** | render error |
| `/attractions/hwange-main-camp` | **500** | render error |
| `/attractions/great-zimbabwe-ruins` | **500** | render error |
| `/attractions/matobo-hills` | **500** | render error |
| `/tours/victoria-falls-rainforest-walk` | **500** | render error |
| `/attractions/does-not-exist` | **500** | no null guard |
| `/tours/does-not-exist` | 200 | "Tour not found" (this page *does* guard) |
| `/tourism` (login redirect target) | **404** | no such page |

`__NEXT_DATA__` from the deployed build:

```
/attractions → destinations: 0, initialAttractions: 10, totalPages: 3
/tours       → initialTours: 10, totalPages: 2
```

The API actually holds **23 attractions** and **18 tours**; only the first page of 10 is ever loaded, and the page then recomputes its own page count from those 10.

### API responses vs. what the frontend reads

| API call | Actual response (verified) | Frontend reads | Result |
| --- | --- | --- | --- |
| `GET /v1/destinations` | `{status, destinations:{results:[…]}}` | `data.results` | always `[]` |
| `GET /v1/attractions` | `{status, attractions:{results, totalPages, totalResults}}` | `data.attractions.results` | ✅ |
| `GET /v1/tours` | `{status, tour:{results, totalPages, totalResults}}` | `data.tour.results` | ✅ (envelope only) |
| `GET /v1/attractions/attractions-within/…` | `{status, results, attraction:[…]}` | `data.data.attractions` | always empty / TypeError |
| `GET /v1/tours/tours-within/…` | `{status, results, tours:[…]}` | `data.data.tours` | always empty / TypeError |
| `GET /v1/attractions-within/…` | `404 {code,errorCode,message}` | — | 404 |
| `GET /v1/attractions/attraction/:slug` | `{status, attraction}` | `data.attraction` | ✅ |
| `GET /v1/tours/tour/:slug` | `{status, tour}` | `data.tour` | ✅ |
| `POST /v1/auth/login` | `{user, tokens:{access,refresh}}` | `data.tokens.access.token` | ✅ |
| `POST /v1/auth/register` | same as login | same | ✅ (then broken) |
| `POST /v1/auth/forgot-password` | `204`, empty body | `response.ok` only | ✅ |
| `GET /v1/tours?…&sortBy=-price` | `400 VALIDATION_ERROR` | — | rejected |
| `GET /v1/attractions?category=Water Falls` | `totalResults: 0` | — | no matches |

### CORS

```
GET /v1/destinations  Origin: http://localhost:3000          → 200
GET /v1/destinations  Origin: https://toursism-frontend.vercel.app → 403
OPTIONS /v1/auth/login Origin: https://toursism-frontend.vercel.app → 403
{"code":403,"errorCode":"FORBIDDEN","message":"Origin not allowed by CORS"}
```

The deployed API only allow-lists `http://localhost:3000`. Server-side `getStaticProps` fetches have no `Origin`, which is why the list pages render; every **browser** call (login, signup, forgot password, "Use my location", distance filter) is rejected before it reaches the route.

### Data-shape facts that drive several bugs

- Every one of the 23 attractions and 18 tours in the live dataset has **exactly one** image (`images.length === 1`). The detail pages hard-code `images[0..2]`.
- Reviews have **no `createdAt`** in responses (the `toJSON` plugin deletes it) and `review.user.profile.photo.url` is `https://ui-avatars.com/...`, which is **not** in `next.config.js › images.domains`.
- Tokens/documents expose `id`, never `_id` (`toJSON.plugin.js` does `delete ret._id`). The frontend uses `_id` as React keys in 7 places.
- Attraction `destination` is populated as `{name, id}`; tour `attraction` is a **string** ObjectId.
- `priceDiscount` is the **discounted price** (booking service uses it as the unit price; the seed sets `price - 5`), not a discount amount.
- Real values: categories are `Waterfall`, `Park`, `Heritage Site`, …; destinations are `Victoria Falls`, `Hwange National Park`, `Bulawayo`, …; tour categories are `Safari`, `Hiking`, `City Tour`, …; `difficulty` is `easy|medium|difficult`.

---

## P0 — production-breaking

### 1. Both detail pages 500: gallery hard-codes three images

`components/attractions/AttractionGallery.js:21,30,42` — also rendered on the tour page (`pages/tours/[slug].js:142`), so it breaks tours too.

```jsx
src={attraction.images[0].url}
src={attraction.images[1].url}   // ← TypeError: cannot read 'url' of undefined
src={attraction.images[2].url}
```

The API allows 0–3 `images` and the live data has 1. Every sampled detail page throws here.

**Fix** — derive the list defensively and render only what exists:

```jsx
import Image from 'next/image';

export default function AttractionGallery({ attraction }) {
  const images = [attraction?.mainImage, ...(attraction?.images || [])]
    .filter((img) => img?.url)
    .map((img) => img.url);

  if (!images.length) return null;

  const [primary, ...rest] = images;
  const stack = rest.slice(0, 2);
  const side = rest[2];

  return (
    <div className="mx-auto mt-6 max-w-2xl h-[600px] sm:px-6 lg:grid lg:max-w-7xl lg:grid-cols-4 lg:gap-x-4 lg:px-8">
      <div className="col-span-2 aspect-h-2 aspect-w-3 overflow-hidden rounded-2xl">
        <Image alt={attraction.attractionName} src={primary} layout="fill" objectFit="cover" priority className="h-full w-full object-cover" />
      </div>
      {stack.length > 0 && (
        <div className="hidden lg:grid lg:grid-cols-1 lg:gap-y-4">
          {stack.map((src, i) => (
            <div key={src} className="aspect-h-2 aspect-w-3 overflow-hidden rounded-2xl">
              <Image alt={`${attraction.attractionName} ${i + 2}`} src={src} layout="fill" objectFit="cover" className="object-cover" />
            </div>
          ))}
        </div>
      )}
      {side && (
        <div className="hidden lg:block aspect-h-5 aspect-w-4 lg:overflow-hidden lg:rounded-2xl">
          <Image alt={attraction.attractionName} src={side} layout="fill" objectFit="cover" className="object-cover" />
        </div>
      )}
    </div>
  );
}
```

> Also guard the OG/Twitter meta tags at `pages/attractions/[slug].js:128,138` — they read `attraction.images[0].url` before the null check.

### 2. Detail pages 500 again: review avatar hostname not allowed

`next.config.js:5` allow-lists only `images.unsplash.com` and `res.cloudinary.com`, but `Reviews` renders `<Image src={review.user.profile.photo.url}>` (`components/attractions/Reviews/Review.js:66-72`) and the API returns `ui-avatars.com` for every seeded profile. `next/image` throws on unconfigured hosts, so even after fixing #1 any page with reviews still 500s.

**Fix** (either):

```js
// next.config.js
images: {
  remotePatterns: [
    { protocol: 'https', hostname: 'images.unsplash.com' },
    { protocol: 'https', hostname: 'res.cloudinary.com' },
    { protocol: 'https', hostname: 'ui-avatars.com' },
  ],
},
```

or, more robust for arbitrary user-supplied avatars, render a plain `<img>` / initial-letter fallback (the component already has a fallback block) unless the host is a known CDN. Prefer the latter if profile photos can point anywhere.

### 3. Destinations always load as an empty list

`lib/data.js:10`

```js
const data = await res.json();
return data.results || [];        // API: { status, destinations: { results: [...] } }
```

`__NEXT_DATA__` proves `destinations: []` in production. This is why the region filter has nothing to map to.

**Fix:** `return data.destinations?.results ?? [];` (and pass `?limit=100`, since the default page is 10 and there are 10 destinations today).

### 4. "Use my location" / distance filter is broken by wrong envelope

- `pages/attractions.js:343` → `setAttractions(data.data.attractions || [])`
- `pages/attractions.js:461` → `data.data.attractions.filter(...)`
- `pages/tours.js:221` → `setTours(data.data.tours || [])`

The API returns `{status, results, attraction}` (attractions) and `{status, results, tours}` (tours). `data.data` is `undefined`, so `.attractions`/`.tours` throws and is swallowed by the surrounding `catch` → "Failed to fetch nearby attractions".

**Fix:** `data.attraction ?? []` and `data.tours ?? []`.

### 5. One geosearch URL is missing a path segment

`pages/attractions.js:455`

```js
`https://api-tourism.onrender.com/v1/attractions-within/${activeDistance}/center/...`
```

Verified `GET /v1/attractions-within/...` → `404 NOT_FOUND`. The correct prefix is `/v1/attractions/attractions-within/...` (used correctly at lines 335 and 409). This branch runs whenever a distance filter is already active and another filter changes.

**Fix:** add `/attractions` to the path.

### 6. Pagination and all list filtering only ever see the first 10 records

- `lib/data.js:63-72` and `lib/loadAttractions.js` request no `page`/`limit`; the API defaults to `limit=10`.
- `pages/attractions.js:139-160` ignores the `totalPages` it receives; it recomputes `Math.ceil(attractions.length / 9)` from the 10 loaded items (`:618-619`).
- `pages/tours.js:98-120` derives `totalPages` as `ceil(10 / 9) = 2` and paginates client-side.

So 13 of 23 attractions and 8 of 18 tours are unreachable, and search/filters/sort only sort the current page.

**Fix:** make the list server-driven. Pass `page` and `limit` to the API and use the returned `totalPages`; refetch when filters change. Example loader:

```js
const API = process.env.NEXT_PUBLIC_API_URL || 'https://api-tourism.onrender.com';

export async function loadAttraction({ page = 1, limit = 9, category, destination, minRating, sortBy } = {}) {
  const p = new URLSearchParams({ page, limit });
  if (category) p.set('category', category);
  if (destination) p.set('destination', destination);       // ObjectId, not name
  if (minRating) p.set('ratingsAverage[gte]', minRating);
  if (sortBy) p.set('sortBy', sortBy);                       // "price:desc", not "-price"

  const res = await fetch(`${API}/v1/attractions?${p}`);
  if (!res.ok) throw new Error(`attractions ${res.status}`);
  const { attractions } = await res.json();

  return {
    attractions: attractions?.results ?? [],
    totalPages: attractions?.totalPages ?? 1,
    totalResults: attractions?.totalResults ?? 0,
  };
}
```

Then in the page, drive `getStaticProps`/`useEffect` from `router.query.page`.

> `sortBy=-ratingsAverage` happens to work for attractions (the paginate plugin turns any `-field` into a descending sort), but it is undocumented. Use `sortBy=ratingsAverage:desc` for consistency with the API reference.

### 7. Registration always ends in "Failed to log in"

`pages/signup.js:53` posts to `fetch("/api/login")`. There is no `pages/api/login.js` — the only Next API routes are `pages/api/contact.js` and the unused `pages/api/attractions-within/[...params].js`. The call 404s, the `if (!loginRes.ok) throw` fires, and the user is shown an error **after** their account was created and cookies were already set.

**Fix:** delete the whole block (lines 52-64). `POST /v1/auth/register` already returns `{user, tokens}`, and the code already stores them on lines 49-51. Then `router.push('/')`.

### 8. Attraction detail page has no null guard

`pages/attractions/[slug].js:121` uses `attraction.id`/`attraction.attractionName` immediately. `getStaticProps` returns `{attraction: null}` on any fetch error (`:63-66`), and an unknown slug returns an API error body, so `/attractions/does-not-exist` renders a 500 instead of a 404. The tour page does guard (`pages/tours/[slug].js:78-86`).

**Fix:**

```js
export async function getStaticProps({ params }) {
  const res = await fetch(`${API}/v1/attractions/attraction/${encodeURIComponent(params.slug)}`);
  if (res.status === 404) return { notFound: true, revalidate: 60 };
  if (!res.ok) throw new Error(`attraction ${res.status}`);
  const { attraction } = await res.json();
  if (!attraction) return { notFound: true, revalidate: 60 };
  // related fetch only after this point
  return { props: { attraction, relatedAttractions }, revalidate: 300 };
}
```

Add `notFound` handling for unknown slugs and a `revalidate` so prebuilt pages do not go stale forever. There is currently a stale prebuilt page for `victoria-falls-zimbabwe` that is served with 200 even though the API now returns 404.

### 9. Maps plot latitude as longitude

GeoJSON is `[longitude, latitude]` (documented and confirmed by the API). These all reverse it:

- `components/attractions/AttractionDetails.js:73-74` and `:97-98`
- `components/common/Map/AttractionMap.js:27-28`
- `components/common/Map/components/MainMarker.js:8-9`
- `components/common/Map/components/HighlightMarkers.js:9-10`

```jsx
longitude: attraction.location.coordinates[1],   // latitude
latitude:  attraction.location.coordinates[0],   // longitude
```

**Fix:** swap to `longitude: coordinates[0]`, `latitude: coordinates[1]`. The inline popup block at `AttractionDetails.js:185-186` and the tour map (`TourDetails.js:201-202`) already use the correct order — so the map starts in the wrong place and then jumps.

### 10. Filter options do not exist in the API data

`pages/attractions.js:48-120` hard-codes:

- categories `National Parks` and `Water Falls` → API has `Park` and `Waterfall`; verified `?category=Water Falls` returns **0**, `?category=Waterfall` returns 3.
- regions `Harare`, `Bulawayo`, `Manicaland`, … → these are compared to `attraction.destination.name`, whose values are `Victoria Falls`, `Hwange National Park`, `Great Zimbabwe`, `Matobo Hills`, `Bulawayo`, `Harare`, `Nyanga`, `Lake Kariba`, `Chimanimani`, `Mana Pools`. Most options can never match.

**Fix:** populate options from the API — `GET /v1/attractions/categories` and `GET /v1/destinations` — and filter by `destination=<id>` server-side rather than by name. Also guard `attraction.destination?.name` (it can be `null` if a destination is deleted).

### 11. Tour fields the API does not have

- `components/tours/TourCard.js:39` renders `{tour.type}` — tours have `category`, so the line is always blank.
- `pages/tours.js:58-66` filter key `type`, compared at `:319` as `tour.type === value` — never matches. Use `category` with real values (`Safari`, `Hiking`, `City Tour`, `Heritage Tour`, `Nature Walk`, …).
- `pages/tours.js:22-52` sort values `-duration`, `-price`, `-ratingsAverage` are **rejected by the API** (`400`, verified) — `/v1/tours` only accepts `field` or `field:asc|desc`. They only "work" today because sorting is done client-side over the 10 loaded rows. Once sorting moves server-side, convert to `duration:desc`, `price:desc`, `ratingsAverage:desc`.

### 12. `priceDiscount` is rendered as if it were a discount amount

`components/attractions/Tours/Tour.js:30-32,125-127` and `components/tours/TourDetails.js:304-306`:

```jsx
${tour.price}                                   // shown as current price
${tour.price + tour.priceDiscount}              // shown as crossed-out price
```

The API defines `priceDiscount` as the **discounted price** (booking uses `tour.priceDiscount ?? tour.price`; the seed sets `price - 5`). For the live tour: `price=45`, `priceDiscount=40` → UI shows **$45 with $85 struck through**; correct is **$40 with $45 struck through**.

**Fix:**

```jsx
const current = tour.priceDiscount ?? tour.price;
const original = tour.priceDiscount != null ? tour.price : null;
const saving = original ? original - current : 0;
```

---

## P1 — correctness and robustness

| # | Location | Problem | Change |
| --- | --- | --- | --- |
| 1 | 7 sites (`AttractionCard.js:18`, `AttractionDetails.js:288`, `Tours/Tour.js:17`, `Recommendations.js:26`, `Reviews/Review.js:21`, `pages/attractions/[slug].js:216`, `pages/tours.js:946`, `pages/attractions.js:1226`) | `key={x._id}` is always `undefined`; `toJSON` removes `_id` | use `x.id` (fall back to `index`) |
| 2 | `Reviews/Review.js:92-93` | The API strips `createdAt` from review JSON, so the date is always absent and the UI falls back to the hard-coded string "From South Africa" | use `review.authorDisplay ?? review.user?.username` for the author; for the date either omit it or add `createdAt` to the review `toJSON` allow-list in the API (small backend change) |
| 3 | `Reviews/Review.js:47` | `[...Array(review.rating)]` throws `RangeError` for fractional ratings; the API validates `rating` with `.precision(1)` | `Math.round(review.rating)` for full stars, or reuse `<RatingStars>` |
| 4 | `login.js:36` | Redirects to `/tourism`, which is 404 | `/` |
| 5 | everywhere | Access token is stored but never sent (`Authorization: Bearer` appears only in the dead `/api/login` call); no refresh-token rotation, no logout | add `lib/auth.js` + attach the header in the API client; call `POST /v1/auth/refresh-tokens` on 401 and `POST /v1/auth/logout` on sign-out |
| 6 | `AttractionHeader.js:43`, `AttractionDetails.js:81,257,298`, `Tours/Tour.js:23`, `TourCard.js:16`, `AttractionCard.js:37` | `mainImage`, `images`, `highlightSpots` are optional in the API; direct property access crashes when they are absent | optional-chain and render fallbacks (`?.url`, `?? []`, placeholder) |
| 7 | `pages/attractions.js:249,488,606` | `attraction.destination.name` crashes when `destination` is `null` (deleted/missing) | `attraction.destination?.name` |
| 8 | `lib/data.js:28-30` | Sends a `Cache-Control` **request** header, which does not cache anything; SSG revalidation is the real control | remove it; use `revalidate` (already present) |
| 9 | `pages/tours/[slug].js:35` | Builds `?attraction=${data.tour.attraction}` without encoding (it is a raw ObjectId, so it works today) and does not guard a failed response | `encodeURIComponent` + `if (!res.ok)` |
| 10 | `pages/attractions/[slug].js:49` | `category` interpolated without `encodeURIComponent` (values contain spaces) and can be the literal `undefined` | `URLSearchParams` + skip when falsy |
| 11 | `pages/attractions.js:382-385` | First click on a distance filter resolves location then returns without applying the filter; the user must click twice | apply the filter after `await getUserLocation()` resolves |
| 12 | `components/tours/TourCard.js:51` | `<DistanceDisplay tour={tour}>` but the component destructures `{ attraction }` → distance never renders | rename the prop or the component's destructuring |
| 13 | every file | API host hard-coded in 10 places; README documents `NEXT_PUBLIC_API_URL` | single `lib/api.js` base URL from env |
| 14 | `pages/api/attractions-within/[...params].js` | Dead route (nothing imports it) with a duplicated ternary and the same envelope mistake | delete it, or fix to `data.attraction` and validate the path segments |
| 15 | `AttractionDetails.js:286-330` | Renders `Activity`, `ExperienceCard` **and** a third custom card for every tour (three cards per tour) | keep one |
| 16 | `components/attractions/Recommend/Recommendations.js` and `components/attractions/Index/…` | Several duplicate component trees (`attractions/attraction/*`, `attractions/Details/*`, `common/Map` vs `attractions/Map`) increase the blast radius of fixes like the coordinate swap | consolidate |

---

## P2 — hygiene

- `lib/loadAttractions.js` is unused **and** wrong (`data.attraction.results` must be `data.attractions.results`). Delete it.
- `getStaticPaths` in both detail pages fetches the default 10 items, so only 10 of 23 / 18 pages are prebuilt; `fallback: 'blocking'` covers the rest but every first hit pays the API round-trip. Fetch with `?limit=100` (the API caps at 100).
- Homepage destination cards (`components/home/PopularDestinations.js`) are hard-coded, all three link to `/attractions/victoria-falls-zimbabwe`, and that page is a stale prebuilt artifact. Consider `/v1/attractions/top-5` or `/v1/destinations`.
- `pages/login.js` / `signup.js` display raw `error.message`; the API returns `{code,errorCode,message}`. Branch on `errorCode` (e.g. `VALIDATION_ERROR`, `DUPLICATE_KEY`) instead.
- No tests, no TypeScript. `sdk/schema.d.ts` is generated by the backend and would catch most of the field-name bugs above if used.

---

## What is implemented correctly

Worth keeping:

- Attraction list envelope (`data.attractions.results`) — `lib/data.js:48-50`.
- Tour list envelope (`data.tour.results`) — `lib/data.js:70`.
- Detail lookups by slug using the documented aliases `/v1/attractions/attraction/:slug` and `/v1/tours/tour/:slug`, with the correct `{status, attraction|tour}` envelope.
- Related-attraction query correctly uses `category`, `limit`, `sortBy` and filters by `id` (`[slug].js:49-53`).
- Related-tours query correctly uses `attraction=<ObjectId>&sortBy=price` (`tours/[slug].js:35`).
- Login and forgot-password request bodies/flow match the API (204 handled via `response.ok`).
- Geosearch URL format (`distance/center/lat,lng/unit/km`) and parameter ranges match the API where the path is right.
- Review author avatar falls back to an initial-letter block when there is no photo.

---

## Recommended structural change

Create one client and route every call through it. This removes the hard-coded host, centralizes envelope handling and auth, and makes the bugs above testable:

```js
// lib/api.js
export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'https://api-tourism.onrender.com').replace(/\/$/, '');

export async function api(path, { method = 'GET', body, token, headers = {}, ...rest } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
    ...rest,
  });

  const payload = (res.headers.get('content-type') || '').includes('application/json')
    ? await res.json()
    : null;

  if (!res.ok) {
    const error = new Error(payload?.message || `Request failed (${res.status})`);
    Object.assign(error, { status: res.status, errorCode: payload?.errorCode });
    throw error;
  }
  return payload;
}
```

Then:

```js
const { attractions } = await api('/v1/attractions?page=1&limit=9');
const { destinations } = await api('/v1/destinations?limit=100');
const { tokens } = await api('/v1/auth/login', { method: 'POST', body: { email, password } });
```

---

## Suggested order of work

1. **Unblock production rendering** — AttractionGallery (#1), image host allow-list (#2), null guards on detail pages (#8), `notFound` handling.
2. **Fix the data bugs** — destinations envelope (#3), geo envelopes (#4), geo URL (#5), `priceDiscount` (#12), `tour.type` (#11), filter option values (#10).
3. **Fix pagination/filtering** — server-driven lists (#6).
4. **Fix auth** — remove `/api/login` (#7), redirect target (#P1-4), token header + refresh (P1-5).
5. **Configure CORS** — set `CORS_ORIGINS` on the API deployment to `http://localhost:3000,https://<frontend-domain>`; otherwise browser auth and geolocation stay blocked no matter what the frontend does. This is an API-side env change (`src/config/config.js` already supports it).
6. **Cleanup** — `id` keys, fractional ratings, review date, dead routes/components, central API client, env var.

## Re-verification checklist

After the fixes, these should all hold:

```bash
# detail pages render
curl -o /dev/null -w '%{http_code}\n' https://<frontend>/attractions/victoria-falls      # 200
curl -o /dev/null -w '%{http_code}\n' https://<frontend>/tours/<slug>                     # 200

# unknown slug is a 404, not a 500
curl -o /dev/null -w '%{http_code}\n' https://<frontend>/attractions/does-not-exist       # 404

# CORS
curl -s -o /dev/null -w '%{http_code}\n' -H 'Origin: https://<frontend>' https://api-tourism.onrender.com/v1/destinations  # 200

# pagination reaches every record
# /attractions should offer ceil(23/9)=3 pages and page 3 should render 5 items
# /tours should offer ceil(18/9)=2 pages and page 2 should render 9 items

# geolocation with an active distance filter renders a non-empty list
```

Manual: log in, confirm the redirect target exists; sign up, confirm it lands on a page without an error; allow location and apply a distance filter; open a tour and confirm the price shows `priceDiscount` as current.

---

## Implementation status — P0 fixes applied

Applied in the working tree (verified with `next build` and a local `next start`):

| P0 | Change |
| --- | --- |
| Gallery crash | `AttractionGallery` builds its image list from `mainImage + images` and renders only what exists. |
| Image host crash | `ui-avatars.com` allow-listed in `next.config.js`; `Reviews` also falls back to initials for any non-allow-listed avatar host. |
| Destinations | `lib/data.js` reads `data.destinations.results` and requests `limit=100`. |
| Geo/filters | Broken `attractions-within` / `tours-within` fetches removed; the list now loads every page once and computes distance from GeoJSON with the haversine helper (which was already correct). First distance-filter click now resolves location and applies immediately. |
| Pagination | Loaders walk `page`/`limit` until `totalPages` is exhausted; `getStaticProps` now passes 23 attractions and 18 tours, with client pagination derived from the full list. |
| Signup | Removed the non-existent `/api/login` call; register already returns tokens. Login redirects to `/` instead of the 404 `/tourism`. |
| Detail 500 / 404 | Attraction detail handles 404 with `notFound`, guards `attraction == null`, and revalidates every 300s; related query uses `URLSearchParams` and `sortBy=ratingsAverage:desc`. Tour detail checks `res.ok`, guards `tour == null`, and tolerates a populated `attraction`. |
| Maps | Longitude/latitude order corrected in `AttractionDetails`, both `AttractionMap`s, `MainMarker`, `HighlightMarkers`, and `SpotPopup`. |
| Filters | Attraction categories come from `/v1/attractions/categories`, regions from `/v1/destinations` (filtered by destination `id`); tour types come from `tour.category`. |
| Tour fields | `tour.type` → `tour.category`; sort values normalised to `field:asc|desc`; price-range filter uses the effective price. |
| `priceDiscount` | All six price renders show `priceDiscount ?? price` as current and `price` as the struck-through original. |

Verification:

```
next build            -> success, 99 pages, 23 attractions + 18 tours SSG'd
GET /attractions      -> 200, pageProps: destinations=10, categories=13, initialAttractions=23
GET /tours            -> 200, pageProps: initialTours=18, categories=13
GET /attractions/victoria-falls                  -> 200
GET /attractions/hwange-main-camp                -> 200
GET /tours/victoria-falls-rainforest-walk        -> 200
GET /attractions/does-not-exist                  -> 404
```

Still required outside this repo: set `CORS_ORIGINS` on the API deployment (for example
`http://localhost:3000,https://toursism-frontend.vercel.app`) so browser calls to
`/v1/auth/*` and any client-side API use are accepted. Until then, login/signup from the
deployed frontend origin will still be rejected with `403 Origin not allowed by CORS`,
even though the request bodies and flow are now correct.

---

## Implementation status — auth/session + P1 cleanups

- Added `apiRequest` / `ApiError` to the existing retrying client in `lib/api.js`
  (the URL normalisation and cold-start retry are unchanged).
- Added `lib/auth.js`: `login`, `register`, `refreshSession`, `logout`,
  `authenticatedRequest`, cookie-backed session helpers, and an `auth-change`
  event. `authenticatedRequest` rotates the refresh token on a 401 or a missing
  access token, and clears the session if rotation fails.
- Added `hooks/useAuth.js`; the navbar now shows the signed-in username and a
  working **Sign out** action on desktop and mobile.
- Login, signup, and forgot-password use the shared client; the client-side
  password rule now matches the API (letters + digits, at least 8 characters).
- Cleanups: `DistanceDisplay` gets the prop it expects, the unused
  `pages/api/attractions-within` proxy is deleted, and `AttractionDetails`
  renders one card per tour instead of three.

Verified against the live API with a Node harness using the real cookie flow:

```
login                                  -> access + refresh stored
authenticatedRequest('/v1/users/me')   -> 200, admin user
invalid access token                   -> 401 -> refresh -> retry succeeds
missing access token                   -> refresh -> retry succeeds
logout                                 -> API call + cookies cleared
```

`next build` succeeds (99 pages) and a local `next start` returns 200 for
`/login`, `/signup`, `/forgot-password`, `/attractions`,
`/attractions/victoria-falls`, and `/tours`.

Deployment note: `CORS_ORIGINS` on the API must include the frontend origin
before browser auth works; this is still an API environment change.
