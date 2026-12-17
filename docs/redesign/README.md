# Visit Zimbabwe — UI redesign

A full light-canvas redesign inspired by [Wander](https://www.wander.com): editorial
photography, Instrument Sans, pill controls, a central search entry point and a
sticky enquiry card on detail pages.

## Design language

| Token | Value | Use |
| --- | --- | --- |
| Canvas | `#ffffff` / `#f7f6f2` | Page and warm editorial sections |
| Ink | `#151515` | Headlines, primary buttons |
| Muted ink | `#707070` | Supporting copy and metadata |
| Accent | `#0e7a44` | Availability / booking actions |
| Radius | `12–32px`, full pills | Photo cards, controls, sheets |
| Type | Instrument Sans (400–700) | Display headlines, UI, body |

Key patterns:

- **Full-bleed hero** with centered display type and a floating two-field search pill.
- **Photo cards with decision data below the image** (title, rating, region, price),
  floating translucent badges, and a circular affordance instead of overlay copy.
- **Detail pages** with a mosaic gallery, title/meta row, save/share pills, a sticky
  sidebar card, and full-width enquiry section.
- **Editorial page heroes** on Plan, Invest and About: warm header band, left-aligned
  display type and a rounded supporting photo, matching the listing headers.
- **Consistent transient states** for route loading, 404 and 500 pages.
- **Light, quiet forms** with warm surfaces, outlined fields and black/green pill CTAs.
- **Minimal chrome**: translucent white nav, one search entry point, grouped menu.

## Screens

| Screen | Preview |
| --- | --- |
| Home (desktop) | ![Home desktop](home-desktop.jpg) |
| Home (mobile) | ![Home mobile](home-mobile.jpg) |
| Attractions listing | ![Attractions](attractions-desktop.jpg) |
| Tour detail | ![Tour detail](tour-detail-desktop.jpg) |
| Plan your trip | ![Plan](plan-desktop.jpg) |
| Plan (mobile) | ![Plan mobile](plan-mobile.jpg) |
| Practical information | ![Practical information](practical-desktop.jpg) |
| Visa information | ![Visa information](visa-desktop.jpg) |
| Invest | ![Invest](invest-desktop.jpg) |
| Special economic zones | ![Special economic zones](sez-desktop.jpg) |
| Weather guide | ![Weather guide](weather-desktop.jpg) |
| Coming soon template | ![Coming soon](coming-soon-desktop.jpg) |
| 404 | ![404](not-found-desktop.jpg) |
| 500 | ![500](error-desktop.jpg) |
| About | ![About](about-desktop.jpg) |
| Meet in Zimbabwe | ![Meet in Zimbabwe](meet-in-zim-desktop.jpg) |
| Contact | ![Contact](contact-desktop.jpg) |
| Sign in | ![Sign in](login-desktop.jpg) |
| Legal pages | ![Terms](terms-desktop.jpg) |

## Verification

- `npm run build -w @visit-zimbabwe/web` — succeeds.
- `npm run test -w @visit-zimbabwe/web` — unit tests pass.
- `npm run test:a11y -w @visit-zimbabwe/web` — all checked routes pass.
- `npm run test:smoke -w @visit-zimbabwe/web` — routes pass, including `/api/search`.
- `npm run test:bundle -w @visit-zimbabwe/web` — all pages within the 230 KB JS budget.
- Visual checks at 1440 px and 390 px wide; no horizontal overflow.

## Admin application

The Admin application is a separate product surface, implemented as its own app
and deployment in this repository (`apps/admin`) rather than as routes inside the
public site. It shares the public design tokens through `packages/config` and
`packages/ui` but uses its own origin, `admin_*` session cookies and
content-security policy. The app currently has the shell, sign-in/session BFF
and placeholder modules. Its visual system, including the additional application
patterns it needs, is documented in the
[Admin UI design guideline](../admin-ui-design-guideline.md).
