# Curiomiles Internal Tools

The internal operations dashboard for Curiomiles. It is a React + TypeScript
single-page app that talks to the Curiomiles backend at `/api/v1`.

## What it covers

| Area                  | Page              | Backend access                                   |
| --------------------- | ----------------- | ------------------------------------------------ |
| Overview              | `/`               | Authenticated session                            |
| Destination catalogue | `/destinations`   | Authenticated session; cities/reference APIs       |
| CRM                   | `/crm`            | `internal.crm.read` (create opportunity: `.manage`) |
| Sales Performance     | `/spd`            | `internal.crm.read` (manage actions: `.manage`)  |
| Trip Catalogue        | `/trips`          | `internal.trips.read` (edit: `.manage`)          |
| Service Inventory     | `/service-inventory` | `internal.services.read` (edit: `.manage`)    |
| Internal users        | `/access/users`   | `internal.users.read`                            |
| Departments           | `/access/departments` | `internal.departments.read`                  |
| Designations          | `/access/designations` | `internal.designations.read`                |
| Roles & permissions   | `/access/roles`   | `internal.roles.read`                            |
| Groups                | `/access/groups`  | `internal.groups.read`                           |

Destinations are city records from the geographic dataset. There is no separate
destination collection. Reference cities are read-only; new destinations are
added to `custom_cities` and merged into the same search, pagination, and map.

The destinations page has two views:

- **Catalogue** — a searchable, paginated city table. Clicking a city name or the
  eye action opens its full details: kind, source, country → region → subregion,
  currency hierarchy, coordinates, administrative areas, and a focused map.
- **Map explorer** — continent cards with live city counts, a Leaflet map with a
  pin per matching city, and a side list. Selecting a pin or list item opens a
  preview card with location, currencies, coordinates, details, and (for custom
  cities) an edit shortcut. Region, country, and search filters apply.
- **New destination** — creates a custom city in `custom_cities`; the region and
  subregion are derived from the selected country.

The overview also shows the full internal-platform roadmap: Destination
Management System, CRM, Sales Performance Dashboard, Trip Catalogue, Service
Inventory, and Team & Access are live, with CMS, bookings, itineraries,
suppliers, finance, analytics, marketing, support, and integrations marked as
planned.

The Trip Catalogue editor includes Media, Vibe Meter, Reviews/Captain/FAQ, and a
full Preview/Publish step. Media Library, Review Management, and Trip Captain
service integrations are intentionally represented by manual inputs/notes until
those services exist.

### CRM

The CRM screen has two tabs:

- **Fresh Leads** — every lead received by `POST /api/v1/crm/leads`, showing its
  UUID, contact details, source, and complete UTM/ad attribution. A filter bar
  searches all lead, source, and UTM fields and filters by created date-time,
  status, hot state, and assignee. An expandable UTM section exposes all 11
  UTM/ad/campaign fields as dropdowns populated with the distinct values stored
  in the database. Phone and email can be copied directly, and assigned leads can
  start an opportunity.
- **Create Opportunity** — creates a pipeline opportunity with contact,
  destination, estimated value, stage, and notes, alongside recent
  opportunities. This tab is shown only to users with `internal.crm.manage`.

Opening a lead enters the lead workspace:

- **Lead Information** — full contact, source, UTM, assignment, status, hot-lead,
  age, and UUID data with an edit action.
- **Sales Activity** — customer requirements/budget/travel details plus an
  attributed follow-up thread and follow-up count.
- **Notes & Remarks** — an internal, timestamped note history.
- **Create Booking** — a five-step stepper for trip bookings:
  1. Trip & Dates — search the Trip Catalogue, map a trip, choose a departure
     batch and pricing option, or enter dates manually when the trip has no
     batches.
  2. Travellers — plus/minus traveller count, per-person discount, and primary
     traveller name, email, country-code mobile, and WhatsApp.
  3. Add-ons — off by default; enable and add multiple services with traveller
     counts, per-person cost, selling amount, discount, and notes.
  4. Deductibles — off by default; add multiple base-package deductions with
     traveller counts, per-person selling/cost, and notes.
  5. Payment details — summary of the pricing option (CostToUs, BaseCost,
     SlashedCost, Cost), add-on and deductible line totals, total selling, total
     cost to us, margin, and optional remarks.
  Service bookings use a shorter two-step version. The booking history for the
  lead remains below the form.
- Hot-lead toggles, assignment, and status changes (`Follow Up`, `Lost`, `Won`,
  `Unassigned`) are available from the workspace header.
- Age uses the convention **Fresh 0–24h → Warm 1–3 days → Aging 3–7 days →
  Stale 7–14 days → Cold 14+ days**.

### Sales Performance Dashboard (SPD)

The **SPD** navigation item below CRM opens `/spd`, a team sales view with:

- KPI cards for total leads, **won conversion rate**, total bookings, and total
  booking revenue.
- **Performance of Sales** — bookings, revenue, assigned leads, and win rate per
  salesperson, with the signed-in user highlighted.
- **Destination contribution** — booking volume and revenue grouped by
  destination.
- **Lead management** — defaults to the signed-in user's assigned leads and can
  switch to **All Leads**. Users can search and filter by status, change lead
  status, toggle the hot flag, add trip or service bookings (with trip-catalogue
  search and mapping) from a modal, open the opportunity flow, or open the full
  lead workspace. Manage-only actions require `internal.crm.manage`.

### Trip Catalogue

The **Trip Catalogue** page (`/trips`) lists trip products and opens an
eight-step editor:

1. **Product Detail** — server-generated UUID product ID, operated-by, title,
   slug, summary, description, visibility, lifecycle, publish version, and a
   Notion-style **Content Block** powered by Editor.js (headings, paragraphs,
   lists, checklists, quotes, and dividers).
2. **Trip Setup** — product ID, trip code, trip type, departure mode, and
   multiple DMS city destinations with one primary destination plus start/end
   destination and start/end point fields.
3. **Itinerary** — choose starts-on-Day-1, starts-with-overnight-journey, or
   ends-with-overnight-journey mode; set regular day count; edit day title,
   overnight location, and description. Each day accepts ordered Stay, Transfer,
   Activity, and Meal components. Stays and activities load from Service
   Inventory; transfers record start/end destinations, travel time in minutes,
   and a roadways/waterways/airways mode; the Add meal form uses checkboxes so
   any or all meals are saved as one component. Components can be reordered or
   moved first, and multiple can be added in a row.
4. **Inclusions & Exclusions** — add and remove numbered inclusion/exclusion
   items.
5. **Media** — desktop and mobile hero image fields with previews. Direct image
   URLs are used until the Media Library service is connected.
6. **Vibe Meter** — “Is this trip for me?” copy, a 1–5 star rating, and optional
   FOMO badges for women-traveller interest, seats left, interested people, and
   almost booked.
7. **Reviews & FAQ** — manually seed multiple reviews, attach a trip captain
   snapshot, and add trip FAQs. Review Management and Trip Captain service
   integrations are pending.
8. **Preview & Publish** — preview the assembled trip page, then **Publish trip**
   or **Save as Draft**.

The editor supports **Save as Draft** from every step, validates the current step
before Continue, and requires confirmation of earlier sections before publishing.
Catalogue management requires `internal.trips.manage`; read access uses
`internal.trips.read`.

### Service Inventory

The **Service Inventory** page (`/service-inventory`) is the onboarding and
management surface for bookable components:

- **Stays** — property type, star rating, check-in/out, Enter-to-add amenity
  chips, breakfast/lunch/dinner meal checkboxes, and multiple picture URLs with
  previews.
- **Vehicles** — vehicle type (including bike), model, seats, driver, AC, and
  multiple picture URLs with previews.
- **Activities** — category, duration, difficulty, participant limits,
  inclusions, and multiple picture URLs with previews.

Each tab has search plus destination-dropdown, type-detail, media, and
active/inactive filters. List rows show the first uploaded picture as a
thumbnail, falling back to the type icon when a record has no pictures. Onboard
and edit forms share search for a required DMS destination plus supplier,
description, and status.
Service inventory does not record price, currency, or rate unit. Viewing
requires `internal.services.read`; onboarding and edits require
`internal.services.manage`.

### Departures & Costing

The **Departures & Costing** page (`/departures`) shows a searchable,
lifecycle-filtered trip catalogue table with thumbnails. Selecting **Manage**
on a trip opens its costing and batch workspace:

- **Costing** — general lines for accommodation (single/double/triple/other
  sharing) or transport vehicles loaded from Service Inventory. A trip uses one
  costing basis at a time: accommodation or transport, never both. Each line
  shows its own Cost to us, Base cost, Slashed cost, and Cost.
- **Departures** — create batches with a start and end date. New batches copy
  the general costing, and every batch card lists each accommodation/transport
  option with its own costs. Each batch can be given dynamic costing, or the
  general costing can be applied to all batches at once.

Read access uses `internal.trips.read`; editing uses `internal.trips.manage`.

Seed demo leads, opportunities, assignments, won leads, and bookings from the
backend repository:

```bash
npm run seed:crm-sample
npm run seed:spd-sample
npm run seed:service-inventory
```

The navigation sidebar stays as an icon-only rail by default, expands fully on
hover or keyboard focus, and collapses back to the rail when the pointer leaves.
On mobile it behaves as a drawer and closes after navigation, overlay click, or
`Escape`. It also closes after selecting any navigation item.

Access-control mutations are gated by their matching `.manage` permission. A
wildcard (`*`) permission, granted only to the seeded `SUPER_ADMIN` role,
satisfies every check. Navigation only shows sections the signed-in user can
read; direct URL access renders the access-denied page. The destination page is
session-gated; custom reference write endpoints are not yet permission-gated on
the backend, so protect them before public deployment.

## Stack

- React 19 + TypeScript, built with Vite
- React Router for routing and route-level code splitting
- TanStack Query for server state, caching, and invalidation
- React Hook Form + Zod for forms and validation
- Leaflet 1.9 for interactive region/destination maps
- lucide-react icons and a small in-repo CSS design system
- oxlint for static analysis

## Getting started

Prerequisites:

- Node.js 24 or newer and npm
- The Curiomiles backend running (defaults to `http://localhost:4000`)
- MongoDB available to the backend, with the internal roles and an admin seeded

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

In a second terminal, start the backend from the sibling `curiomiles-backend`
repository (`npm run dev`). If this is a fresh database, seed the first internal
admin there:

```bash
INTERNAL_ADMIN_NAME="Super Admin" \
INTERNAL_ADMIN_EMAIL="pratiyush@curiomiles.com" \
INTERNAL_ADMIN_PASSWORD="a-long-password" \
npm run seed:internal-admin
```

Sign in with that email and password. The seed is idempotent and is also the
lockout-recovery path.

## Environment variables

Vite only exposes variables prefixed with `VITE_` to browser code. Never put a
secret, MongoDB connection string, JWT secret, or Google client secret in this
file — everything here is shipped in the client bundle.

| Variable               | Default                 | Purpose                                                |
| ---------------------- | ----------------------- | ------------------------------------------------------ |
| `VITE_API_BASE_URL`    | `/api/v1`               | Browser-facing API base path                           |
| `VITE_PROXY_TARGET`    | `http://localhost:4000` | Backend origin used by the Vite dev proxy              |
| `VITE_GOOGLE_CLIENT_ID`| empty                   | Google Web OAuth client ID; empty disables Google SSO  |
| `VITE_ENABLE_PASSWORD_LOGIN` | `false`           | Show the work email/password sign-in form              |

Copy `.env.example` to `.env.local` for local overrides. `.env` and `.env.*`
files are git-ignored.

## Backend integration

During development, Vite proxies `/api` to `VITE_PROXY_TARGET`, so the browser
stays on the same origin and no CORS setup is needed:

```text
Browser → http://localhost:5173/api/v1/... → http://localhost:4000/api/v1/...
```

In production, serve the built `dist/` from a static host and reverse-proxy
`/api` to the backend. Alternatively set `VITE_API_BASE_URL` to the backend's
absolute URL and add the frontend origin to the backend's `CORS_ORIGIN`. Keep
`VITE_API_BASE_URL` and the proxy configuration aligned — the app appends paths
such as `/internal/auth/me` to it.

The browser never connects to MongoDB. All database access stays in the backend.

The map uses OpenStreetMap raster tiles. The Leaflet attribution is rendered in
the map corner. Map tiles require a browser network connection; keeping the
attribution and following the
[OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/)
is required, and a production deployment should consider a dedicated tile
provider.

## Authentication and sessions

- Login accepts a Google ID token. The work email/password form is hidden
  unless `VITE_ENABLE_PASSWORD_LOGIN=true`; the backend endpoint remains
  available either way.
- The backend returns a short-lived JWT; it is kept in `sessionStorage` under
  `curiomiles.internal.token`, so closing the tab ends the session.
- On startup the app calls `GET /internal/auth/me` to refresh the user, roles,
  groups, and effective permissions.
- Every request refreshes identity server-side, so role changes and
  deactivations take effect on the next request rather than waiting for the JWT
  to expire.
- A `401` clears the cached session and returns the user to `/login`. A `403`
  lets the app show the access-denied state.
- Signing in or out clears the TanStack Query cache to avoid leaking data
  between accounts.

## Google SSO

Google sign-in uses Google Identity Services in the browser and verifies the ID
token on the backend.

1. Create a **Web application** OAuth client in Google Cloud Console.
2. Add `http://localhost:5173` (and the production origin) to **Authorized
   JavaScript origins**.
3. Set the same client ID as `GOOGLE_CLIENT_ID` in the backend `.env` and as
   `VITE_GOOGLE_CLIENT_ID` in this app's `.env.local`.
4. Restart both dev servers.

Only verified `@curiomiles.com` accounts are accepted. Existing internal users
are linked on first Google sign-in. `pratiyush@curiomiles.com` is
auto-provisioned as the super admin when roles are seeded; every other staff
member must be created by an admin first. If `VITE_GOOGLE_CLIENT_ID` is empty,
the login page shows a configuration hint instead of the Google button.

## Scripts

| Command             | Description                                       |
| ------------------- | ------------------------------------------------- |
| `npm run dev`       | Start Vite with HMR and the API proxy             |
| `npm run build`     | Type-check and produce a production build in `dist/` |
| `npm run typecheck` | Run the TypeScript project build without emitting |
| `npm run lint`      | Run oxlint                                        |
| `npm run preview`   | Preview the production build locally              |

## Project structure

```text
src/
  api/          fetch client, DTOs, typed endpoint functions
  auth/         auth context, route guards, permission constants
  components/   layout, destination map, shared access pages, and UI kit
  pages/        overview, destination, CRM, and access-management routes
  pages/        lazy-loaded route pages
  hooks/        small reusable hooks
  types/        shared TypeScript types
  utils/        formatting and helper functions
```

## Production checklist

- Build with `npm run build`; deploy only `dist/`.
- On Vercel, the included `vercel.json` rewrites non-file routes to
  `/index.html` so BrowserRouter deep links such as `/login` resolve.
- `VITE_API_BASE_URL` is the browser-facing API base. A relative `/api/v1`
  uses the Vite dev proxy locally; production builds prefix it with
  `VITE_PROXY_TARGET` (the backend origin) so the static app calls the API
  directly. Set an absolute `VITE_API_BASE_URL` to override this.
- Terminate TLS at the static host or reverse proxy.
- Keep the backend's `CORS_ORIGIN` limited to the deployed frontend
  origin(s).
- Configure the Google OAuth client's authorized origins for the production
  hostname.
- Add authentication/authorization to the backend's custom reference write
  endpoints before exposing the API publicly.
- Confirm map tile attribution remains visible and use a tile provider that
  permits your expected traffic.
- Do not commit `.env.local` or any file containing credentials.
- Restart the backend after changing its environment so the new JWT/Google
  configuration is loaded.

Backend setup, API contracts, RBAC rules, and SSO details live in the sibling
[`curiomiles-backend`](../curiomiles-backend) repository, starting with its
`README.md` and `docs/security.md`.
