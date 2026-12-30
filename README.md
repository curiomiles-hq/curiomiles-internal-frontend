# Curiomiles Internal Frontend

Base frontend scaffold for the Curiomiles internal tools, built with Vite,
React 19, TypeScript, Tailwind CSS v4, and shadcn/ui. It contains the app shell,
design tokens, light/dark theming, and dev proxy configuration. Features, pages,
and routes are added on top.

## Tech stack

- React 19 + TypeScript
- Vite 8
- Tailwind CSS v4 (`@tailwindcss/vite`)
- shadcn/ui (Radix, Nova preset) + Lucide icons
- oxlint

## Getting started

Requirements: Node.js and npm.

```bash
npm install
cp .env.example .env.local   # optional local overrides
npm run dev
```

The dev server runs on `http://localhost:5173`. Requests to `/api` are proxied
to `VITE_PROXY_TARGET` (default `http://localhost:4000`).

## Scripts

| Script              | Purpose                         |
| ------------------- | ------------------------------- |
| `npm run dev`       | Start the Vite dev server       |
| `npm run build`     | Type-check and build to `dist/` |
| `npm run preview`   | Preview the production build    |
| `npm run typecheck` | Type-check without emitting     |
| `npm run lint`      | Run oxlint                      |

## Project structure

```
src/
├── api/
│   ├── client.ts            # fetch wrapper, ApiError, Bearer token + 401 handling
│   ├── auth.ts              # Google SSO login + /auth/me endpoints
│   ├── stays.ts             # stays + options/amenities endpoints
│   ├── transports.ts        # transports list/create/update endpoints
│   ├── activities.ts        # activities list/create/update endpoints
│   ├── supply-options.ts    # supply options list/create/update/delete endpoints
│   ├── users.ts             # users list/create/update endpoints
│   ├── access.ts            # departments/designations + permissions endpoints
│   ├── geo.ts               # geo search/places/countries/admin/features endpoints
│   ├── destinations.ts      # curated destinations, workflow, categories, overview
│   ├── destination-imports.ts # GeoNames import management endpoints
│   └── media.ts             # media folders, image list/upload/delete endpoints
├── components/
│   ├── ui/                  # shadcn/ui components
│   ├── supply/
│   │   ├── stay-card.tsx        # stay listing card + edit action
│   │   ├── stay-filters.tsx     # filter controls (option IDs)
│   │   ├── stay-form-dialog.tsx # add/edit stay dialog
│   │   ├── transport-card.tsx        # transport listing card + edit action
│   │   ├── transport-filters.tsx     # transport filter controls
│   │   ├── transport-form-dialog.tsx # add/edit transport dialog
│   │   ├── activity-card.tsx         # activity listing card + edit action
│   │   ├── activity-filters.tsx      # activity filter controls
│   │   ├── activity-form-dialog.tsx  # add/edit activity dialog
│   │   ├── supply-option-edit-dialog.tsx   # rename supply option
│   │   └── supply-option-delete-dialog.tsx # delete supply option
│   ├── users/
│   │   ├── user-card.tsx        # user listing card + edit action
│   │   ├── user-filters.tsx     # search, department, designation filters
│   │   └── user-form-dialog.tsx # onboard/edit user dialog
│   ├── access/
│   │   ├── require-permission.tsx    # route guard for permission keys
│   │   ├── taxonomy-manager.tsx      # departments/designations CRUD page
│   │   ├── name-edit-dialog.tsx      # rename dialog
│   │   └── delete-confirm-dialog.tsx # delete confirmation dialog
│   ├── destination/
│   │   ├── destination-search-picker.tsx # searchable destination attachment picker
│   │   ├── destination-map.tsx        # Leaflet + OSM map, clustering, picker sync
│   │   ├── place-detail-panel.tsx     # place detail, names, relations, mini map
│   │   ├── create-destination-dialog.tsx # place search → destination workflow
│   │   └── status-badges.tsx          # workflow/publication/import badges
│   ├── media/
│   │   ├── media-details-dialog.tsx   # full preview + metadata/dimensions/aspect ratio details
│   │   ├── media-edit-dialog.tsx      # edit existing media metadata
│   │   ├── media-folder-dialog.tsx    # create/rename media folders
│   │   ├── media-picker-dialog.tsx    # shared folder/image picker
│   │   ├── media-tag-input.tsx        # tag chips + existing tag suggestions
│   │   └── media-upload-dialog.tsx    # upload metadata form (title, alt, destination, tags, source)
│   ├── auth/
│   │   ├── google-sign-in-button.tsx # Google Identity Services button
│   │   └── user-menu.tsx             # top-bar profile + sign out
│   ├── phone-number-field.tsx # country code + national number input
│   ├── app-layout.tsx       # Sidebar shell + top bar + Outlet
│   ├── app-sidebar.tsx      # Sidebar navigation (Home, Supply, Destination, Media, Users, Access Control)
│   ├── mode-toggle.tsx      # Light / Dark / System menu
│   ├── theme-context.ts     # Theme context + useTheme hook
│   └── theme-provider.tsx   # Applies .dark/.light on <html>
├── auth/
│   ├── auth-context.ts      # AuthContext + useAuth hook
│   ├── auth-provider.tsx    # session restore via /auth/me, signIn/signOut, 401 reset
│   └── require-auth.tsx     # redirects anonymous users to /login
├── hooks/
│   └── use-mobile.ts        # Sidebar mobile breakpoint hook
├── lib/
│   ├── phone.ts             # libphonenumber-js country/phone helpers
│   ├── image-upload.ts      # resize/convert images to WebP before upload
│   ├── media-info.ts        # dimensions/aspect-ratio/duration/byte formatting + metadata extraction
│   ├── media-upload.ts      # direct S3 presign+PUT or multipart upload helper
│   └── utils.ts             # cn() helper
├── pages/
│   ├── home-page.tsx
│   ├── login-page.tsx
│   ├── not-found-page.tsx
│   └── supply/
│       ├── stays-page.tsx         # Stays listing, filters, pagination
│       ├── stay-data.ts           # stay DTO types + display constants
│       ├── stay-filter-state.ts   # filter state helpers
│       ├── transport-page.tsx     # Transport listing, filters, pagination
│       ├── transport-data.ts      # transport DTO types
│       ├── transport-filter-state.ts
│       ├── activities-page.tsx    # Activities listing, filters, pagination
│       ├── activity-data.ts       # activity DTO types + duration labels
│       ├── activity-filter-state.ts
│       ├── supply-options-page.tsx # Supply option tabs + add/edit/delete
│       ├── supply-option-data.ts  # option categories, tabs, DTO types
│       └── supply-placeholder-page.tsx
│   ├── media/
│   │   └── media-page.tsx         # Media tab: folders, upload grid, copy S3 link
│   ├── users/
│   │   ├── users-page.tsx         # Users listing, filters, pagination
│   │   ├── user-data.ts           # user DTO types
│   │   └── user-filter-state.ts   # filter state helpers
│   └── access/
│       ├── access-data.ts           # NamedRef, permission keys/catalog types
│       ├── access-taxonomy-page.tsx # Departments / Designations pages
│       └── permissions-page.tsx     # Permission rules by dept/designation
├── App.tsx                  # Routes
├── main.tsx                 # Browser entry (router, theme, tooltip providers)
├── index.css                # Tailwind import + shadcn theme tokens
└── vite-env.d.ts            # Vite environment typings
public/
└── favicon.svg
components.json              # shadcn/ui configuration
```

## Login (Google SSO only)

- `/login` is the only public page. It renders the Google Identity Services
  button (`VITE_GOOGLE_CLIENT_ID`) and exchanges the Google ID token via
  `POST /api/v1/auth/google`.
- Only verified Google accounts on the configured Curiomiles domain (`@curiomiles.com`)
  that are already onboarded in Users can sign in. Unprovisioned accounts see the
  backend error message.
- The returned access token is stored in `localStorage['curiomiles.accessToken']`,
  attached as `Authorization: Bearer …` by `apiRequest`, and restored via
  `GET /api/v1/auth/me` on reload. Any 401 clears the token and redirects to
  `/login` via `RequireAuth`.
- The top bar shows the signed-in user menu (name, email, designation/department)
  with **Sign out**.

## Navigation

- The app shell uses the shadcn `Sidebar` (collapsible to icons on desktop,
  off-canvas sheet on mobile).
- **Workspace** contains Home, Supply (collapsible), Product (`/products`),
  Media (`/media`), Users (`/users`), and Access Control (collapsible).
- **Supply** links (each filtered by permission):
  - Stays — `/supply/stays`
  - Transport — `/supply/transport`
  - Activities — `/supply/activities`
  - Supply Options — `/supply/options`
- **Product** — `/products` (gated by `product.manage`; includes Add a
  Product at `/products/new`, read-only View at `/products/:id/view`, Edit at
  `/products/:id/edit`, Packages at `/products/:id/packages`, Itinerary at
  `/products/:id/itinerary`, Inclusion / Exclusion / FAQ at
  `/products/:id/inclusion-exclusion-faq`, Media at `/products/:id/media`, and
  Publish at `/products/:id/publish`).
- **Media** — `/media` (gated by `media.manage`).
- **Access Control** links (each filtered by permission):
  - Departments — `/access/departments`
  - Designations — `/access/designations`
  - Permissions — `/access/permissions`
- Routes are declared in `src/App.tsx` with React Router; page files live in
  `src/pages/`.

## Users

- `/users` lists internal users from the backend (`GET /api/v1/users`) with
  server-side name/email search, `departmentId`/`designationId` filters (option
  lists from `/access/departments` and `/access/designations`), and pagination.
- **Onboard user** opens a dialog to create a user (`POST /api/v1/users`) with
  first name, last name, phone number (country code + number via
  `libphonenumber-js`), email, designation select, and department select.
- **Edit** on each user card opens the same dialog prefilled
  (`PATCH /api/v1/users/:id`).
- Onboarding/editing is hidden unless the current view has `users.manage`;
  viewing requires `users.view`.
- Data is stored in MongoDB (`users`); seed local data with the backend's
  `npm run seed:users-sample`.

## Access Control & frontend RBAC

- `/access/departments` and `/access/designations` manage department and
  designation masters (add, rename, delete) via `/api/v1/access/*`.
- `/access/permissions` configures which tabs/actions each department and
  designation may use. Tabs are grouped under "Visible tabs" and actions (such
  as "Add / edit users") under "Actions"; checking "Add / edit users"
  automatically grants the Users tab.
- Effective permissions for a user are the union of their department rule and
  designation rule, returned by the login/`/auth/me` session response.
- Permission-based UI visibility is enforced on the frontend: sidebar links,
  route guards (`RequirePermission`), and action buttons use `useAuth().can`.
  Backend API routes require a valid Bearer token; destination, media, and
  product endpoints also enforce their permission keys server-side (`403
  PERMISSION_DENIED`).

## Supply — Stays

- `/supply/stays` lists stays from the backend (`GET /api/v1/supply/stays`),
  with server-side filters (name search, destination, location, type, hotel
  category, star rating, status, room options, amenities), pagination, and
  facets for destination/location filter options.
- Option masters (stay types, hotel categories, room options, amenities) come
  from `GET /api/v1/supply/stays/options`; stays reference them by ID and the API
  resolves them to `{ id, name }` for display. There are no hard-coded option
  lists in the frontend.
- **Add stay** opens a dialog to create a stay (`POST /api/v1/supply/stays`)
  with name, destination, location, type, category, star rating, room options,
  map pin URL, amenities, status, and vendor POC (country code + number via
  `libphonenumber-js`). Custom amenities call
  `POST /api/v1/supply/stays/amenities` and are stored in MongoDB.
- **Edit** on each stay card opens the same dialog prefilled
  (`PATCH /api/v1/supply/stays/:id`).
- Photos: **Add photo** opens the shared media picker dialog to choose existing
  images from a folder or upload new images with metadata; each added stay photo
  has a tag selector. Destination and location are searchable destination
  pickers.
- Data is stored in MongoDB (`supply_stays` + `supply_options`); the frontend
  has no sample data. Seed local data with the backend's
  `npm run seed:stays-sample`.

## Supply — Transport

- `/supply/transport` lists transports from the backend
  (`GET /api/v1/supply/transports`) with server-side search by name, kind and
  driven-by filters (options from `GET /api/v1/supply/options`), and pagination.
- **Add transport** opens a dialog to create a transport
  (`POST /api/v1/supply/transports`) with transport name, kind and driven-by
  option selects, capacity (whole number 1–1000), description, and photo.
  Transport requests send `kindId`/`drivenById`; responses resolve them to
  `{ id, name }`.
- **Edit** on each transport card opens the same dialog prefilled
  (`PATCH /api/v1/supply/transports/:id`).
- Photos: **Add photo** opens the shared media picker dialog to choose an
  existing image or upload a new one.
- Data is stored in MongoDB (`supply_transports`); seed local data with the
  backend's `npm run seed:transports-sample`.

## Supply — Activities

- `/supply/activities` lists activities from the backend
  (`GET /api/v1/supply/activities`) with server-side search by name, destination,
  category, and duration filters (destination options come from API facets,
  categories from `GET /api/v1/supply/options`), and pagination.
- **Add activity** opens a dialog to create an activity
  (`POST /api/v1/supply/activities`) with name, destination, category select,
  start location, end location, duration, description, and photos. Duration is
  sent as `durationMinutes` (`240` Half Day / `480` Full Day) and displayed as
  Full Day (8 Hrs)/Half Day (4 Hrs); category is sent as `categoryId` and
  resolved to `{ id, name }` in responses.
- **Edit** on each activity card opens the same dialog prefilled
  (`PATCH /api/v1/supply/activities/:id`).
- Photos: **Add photo** opens the shared media picker dialog to choose existing
  images from a folder or upload new ones.
- Data is stored in MongoDB (`supply_activities`); seed local data with the
  backend's `npm run seed:activities-sample`.

## Media

- The sidebar includes a top-level **Media** tab (`/media`) gated by the
  `media.manage` permission.
- Users can create, rename, and delete folders; upload images
  (JPEG/PNG/WebP/GIF) and videos (MP4/WebM/MOV); filter the folder view by
  **All / Images / Videos**; search by title/alt/file name; delete media items;
  and copy each item's S3 link. The backend detects image vs video automatically
  from file bytes. Deleting a folder removes its media from storage. Raster
  images are resized/converted to WebP (max edge 2000 px) in the browser before
  upload; videos upload unchanged.
- Uploading opens the shared `MediaUploadDialog`: each file needs a **Title**
  and optional **Alt text**, plus shared **Destination** (search picker backed
  by the destination service), **Tags** (type manually or pick existing tag
  suggestions; duplicates merge case-insensitively), and **Source**
  (`Internal` / `Vendor`). The dialog shows per-file errors and retries failed
  files without re-uploading successful ones.
- Uploads use presigned direct-to-S3 `PUT`s when `GET /api/v1/media/config`
  reports `directUpload: true` (S3-backed deployments, including large videos),
  and the backend multipart endpoint when local storage is active.
- The shared `MediaPickerDialog` is used wherever images are selected: stays
  (multiple, with per-photo tag select), activities (multiple), transports
  (single), and destination images (multiple). It lists folders, searches and
  selects images, opens the upload dialog for new images, and creates a folder
  inline when none exists.
- Media cards use a fixed-size 4:3 preview with uniform card height so every
  image and video lines up in the grid. Clicking a preview or its S3 link opens
  the media in a new browser tab; the copy button copies the S3 link instead.
  Cards also show the media dimensions, aspect ratio (e.g. `16:9`, `1:1`, `4:3`,
  or any reduced `w:h` ratio), video duration, and description/alt text. Each
  card has an info button opening a full details dialog (preview, description,
  file size, dimensions, aspect ratio/orientation, duration, destination,
  folder, tags, source, timestamps, media ID, S3 key and link) and an edit
  button (`PATCH /api/v1/media/assets/:id`) to change title, alt text,
  destination, tags, and source. Uploads extract width/height/duration in the
  browser before upload so the API stores them.
- All media calls use `/api/v1/media/*`; links returned in local development
  point to the backend local media driver, and production links point to the
  configured S3 bucket/CDN.

## Product

- The sidebar includes a top-level **Product** tab (`/products`) gated by the
  `product.manage` permission.
- `/products` lists products from `GET /api/v1/products` as a list with
  debounced search (title/slug/product code), filters for lifecycle, visibility,
  operator, product type, and departure mode, and pagination. Each list row
  shows product title/code/slug, lifecycle, type, departure mode, operator,
  visibility, women-only badge, destinations (primary highlighted), start → end
  points, configured packages (with canonical mapping when renamed), age/group
  range, and updated/published dates. Row actions are **View**, **Edit**, and
  **Publish** (draft only; opens the Step 6 Publishing Checks screen); the
  product title also opens View. **Manage options** opens the
  shared audience/theme dialog and **Add a Product** opens the stepper.
- **View** (`/products/:id/view`) is a read-only view of all saved product data
  — Product Details, Packages, Itinerary (tier tabs and read-only item rows),
  Inclusion / Exclusion / FAQ (tier tabs, special notes, FAQs), and Desktop /
  Mobile media with cover previews. It renders no inputs, forms, or mutation
  actions so accidental edits are not possible; explicit **Edit Product** and
  draft **Review & Publish** links navigate away only when clicked.
- The stepper (`/products/new`, `/products/:id/edit`) starts with **Step 1:
  Product Details** plus **Search & Sharing**:
  - Title and slug (auto-generated from title until edited, displayed as
    `curiomiles.com/trip/<slug>` with a “Generate from title” reset).
  - **Operated by** radio (`In-House (Curiomiles)` / `Partner` / `DMC`),
    nothing preselected for new products; selecting DMC reveals required **DMC
    Name** and **Product Link** inputs.
  - **Visibility** radio (`Public` / `Internal`, nothing preselected); read-only
    **Lifecycle** (`Draft`/`Published`); **Product Code**; **Product Type** radio
    (`Community` / `Customised`, nothing preselected); read-only derived
    **Departure Mode** (`Community` → Fixed Dates, `Customised` → On Request).
  - **Destinations** multi-picker backed by `GET /api/v1/destinations/search`:
    select multiple, mark one mandatory primary (first added becomes primary,
    can be changed, removal re-assigns), add more via the search popover.
  - **Start Point**, **End Point**, **Age** min/max (years), **Group Size**
    min/max (persons), **Women Only Product** toggle.
  - **Built around an Event** optional searchable single-select populated from
    `/api/v1/supply/activities` (search by activity name or destination);
    **Who it's for** and **Product Theme** multi-select chips from
    `GET /products/audiences` / `GET /products/themes`, with **Manage options**
    opening a dialog to add new values to both collections from one place.
  - **Meta Title**, **Meta Description**, and a **Vibe of this Product**
    heading containing a **Title** input (API field `vibeTitle`) that defaults
    to “Is this trip for me?”. There is no description textarea: activity
    category rating rows sit directly inside the same section — select a
    category from Supply Options `activity_category`, rate it 1–5 stars, and
    use **Add Category** (plus refresh/link to Supply Options when permitted).
  - Stepper footer has **Save product** / **Save changes** plus **Next:
    Packages**, which saves Step 1 and continues to Step 2; the header stepper
    shows all six steps (Product Details → Packages → Itinerary → Inclusion /
    Exclusion / FAQ → Media → Publish), with later steps clickable once the
    product exists. **Review & Publish** in the Step 1 header saves and opens
    Step 6.
  - **Step 2: Packages** (`/products/:id/packages`) manages the product's
    package tiers. Budget, Standard, and Premium are shown as selectable
    checkbox cards with a persistent **Backend tier** badge; selecting a tier
    reveals its required **Website display name** input (defaulting to the
    canonical label and editable to any 1–60 char label while the backend tier
    always stays `budget`/`standard`/`premium`). No tier is preselected; saving
    allows zero selected tiers as a draft and only selected tiers require
    non-blank display names. Saving calls `PUT /api/v1/products/:id/packages`
    and returns tiers in canonical order. Product cards show the configured
    package labels with canonical mapping and include a **Packages** action;
    publishing is rejected until at least one tier is saved. Step 2 offers
    **Next: Itinerary** (saves packages and continues even with no tier
    selected).
  - **Step 3: Itinerary** (`/products/:id/itinerary`) builds one shared
    day-wise itinerary used across tiers. First choose **How does this trip
    start and end?** (Starts on Day 1; Starts on Day 1 with an end day; Starts
    with an overnight journey with an end day; Starts with an overnight
    journey) and the number of numbered days; the shared skeleton generates
    Start Day / End Day entries where selected. Each day card has Day Title,
    an overnight field labelled **Overnight In** for numbered days or
    **Journey Ends In** for Start Day / End Day, Description, and tabs only for
    the package tiers selected in Step 2 (using website display names while the
    backend tier stays canonical). If no tiers are selected, day-wise tier
    editing is hidden with a prompt to add a tier on Step 2 while shared day
    fields remain editable.
    **Overnight In** (numbered days) / **Journey Ends In** (Start Day / End
    Day) is a destination dropdown listing only the destinations selected on
    the product's Product Details screen.
  - Each day/tier tab shows the package display name with **Complete /
    Incomplete** status and a contextual line (`Overnight in …`, `Travelling
    tonight · no stay needed`, or `Journey ends today`). The planner uses one
    ordered row list mixing stays, transfers, activities, notes, and meals —
    every row has drag-and-drop + up/down reorder and a remove button.
  - Quick-add toolbar: **+ Stay** opens the Stays popup (added stays list +
    Add Stay opening a Supply stay picker; multiple stays allowed); **+
    Transfer** opens the Add Transfer dialog (Start/End Destination from the
    Destination service, Start/End Name, Mode Airways/Waterways/Railways/
    Roadways); **+ Activity** opens a searchable multi-select Supply activity
    dialog; **+ Meals** adds an inline Meals row with Breakfast/Lunch/Dinner
    checkboxes (disabled once meals row exists); **+ Note** adds a note.
    Rows have **Change** for stays/activities/notes and **Edit** for transfers
    (prefilled dialogs). Stays show name plus resolved star rating/type/
    location, activities show name plus duration and a **Leisure activity**
    toggle (default off; turn on when the customer does the activity on their
    own — shows a Leisure badge), transfers show route + mode + resolved
    destinations, and all item types reorder together.
  - Copy controls on each tier: **Copy day from [other tier]** and **Copy all
    days from [other tier]** copy that tier's item content into the current
    tier/day or across all days; these only list other selected package tiers. **Save itinerary** calls
    `PUT /api/v1/products/:id/itinerary`, preserving unified item order per
    day and tier, and **Next: Inclusion / Exclusion / FAQ** saves and continues.
  - **Step 4: Inclusion / Exclusion / FAQ**
    (`/products/:id/inclusion-exclusion-faq`) has tier tabs only for the
    package tiers selected in Step 2 using the website display names (canonical
    Budget/Standard/Premium in the backend), or a prompt to select a tier when
    none are selected, and three sections: **Inclusions**, **Exclusions**, and
    **Frequently Asked Questions**. Inclusions and Exclusions each provide a **Same inclusions /
    exclusions for all packages** toggle plus an ordered entries list
    (**Add Inclusion/Exclusion**, inline edit dialog, up/down reorder, remove)
    and an ordered **Special Notes** list with heading + summary (**Add Special
    Note**, edit, reorder, remove). FAQs provide a **Same FAQ for all tiers**
    toggle and an ordered question + answer list (**Add FAQ**, edit, reorder,
    remove). Turning a shared toggle on mirrors the active tier's content (or
    the first non-empty tier) to all three tiers immediately; turning it off
    leaves identical content independently editable per tier. **Back to
    Itinerary**, **Save Inclusion / Exclusion / FAQ**, and **Next: Media** call
    `PUT /api/v1/products/:id/inclusion-exclusion-faq`.
  - **Step 5: Media** (`/products/:id/media`) manages Desktop and Mobile
    images separately. Each section has **Add Desktop/Mobile Images**, which
    opens the Media Gallery picker filtered to images with multi-select
    selection and an **Upload images** button to upload multiple new images
    into the selected gallery folder; uploaded images are auto-selected and
    added with **Add selected**. Each section also has image cards with
    dimensions/aspect ratio, up/down reorder, remove, and a
    **Set as cover** toggle. Selecting one image creates a **Single image
    cover**; selecting multiple images creates an **Image carousel cover**
    (up to 10 images, order follows image order). **Choose Video Cover** opens
    the Media Gallery picker filtered to videos (single selection, with video
    upload support) for a **Single video cover**; video can be replaced or
    cleared. At least one Desktop image, one Mobile image, and a cover for
    each viewport are required before saving; **Save Media** calls
    `PUT /api/v1/products/:id/media`, and **Next: Publish** saves and continues
    to Step 6.
  - **Step 6: Publish** (`/products/:id/publish`) shows **Publishing Checks**
    loaded from `GET /api/v1/products/:id/publishing-checks`: an overall
    progress summary plus per-step cards (Product Details, Packages, Itinerary,
    Inclusion / Exclusion / FAQ, Media) with Complete/Missing check rows and
    **Open Step N** links. **Refresh** reloads the product and checks. The
    footer has exactly two actions: **Save Draft** (`POST
    /api/v1/products/:id/save-draft`, keeps lifecycle draft and shows a
    confirmation) and **Publish** (`POST /api/v1/products/:id/publish`, disabled
    until all 10 checks pass). After publishing, both actions lock and the
    Published state is shown on reload.
  - **Draft persistence & autosave**: Step 1 creates/updates the Draft product
    in MongoDB when saving or continuing (including clicking Step 2 from a
    valid new product); each step autosaves valid changes with a debounce
    (Step 1 ~1s, Packages ~0.7s, Itinerary ~1s, Inclusion / Exclusion / FAQ ~1s,
    Media ~1s) and serializes saves so newer edits are never overwritten. Valid state is flushed before switching
    stepper steps/back links; invalid or pending edits are written to
    per-tab `sessionStorage` (`curiomiles:product-draft:<productId|new>:<details|packages|itinerary|inclusion-exclusion-faq|media>`)
    and restored when returning, clearing after a confirmed backend save. A
    status indicator shows Saving draft / Draft saved / Unsaved changes kept
    locally / Draft save failed. Existing edits autosave; once saved as Draft,
    **Publish product** moves it to Published. Client and server validation are
    surfaced inline and in alerts.

## Supply — Supply Options

- `/supply/options` displays tabbed option categories (`stay_type`,
  `hotel_category`, `room_option`, `amenity`, `transport_kind`,
  `transport_driven_by`, `activity_category`) loaded from
  `GET /api/v1/supply/options`, with counts per tab.
- Within each tab users can **add** an option (`POST /api/v1/supply/options`),
  **rename** it via dialog (`PATCH /api/v1/supply/options/:id`), and **delete**
  it via confirmation dialog (`DELETE /api/v1/supply/options/:id`).
- Duplicate names per category surface the server conflict error; deleting an
  option referenced by a stay, transport, or activity is rejected with the
  server's in-use message.
- Stays, transport, and activity forms/filters read option IDs and names from
  these endpoints; there are no hard-coded option lists in the frontend.

## shadcn/ui

- `components.json` configures shadcn/ui (style `radix-nova`, neutral base,
  Tailwind v4 CSS variables, `@/` aliases).
- UI primitives live in `src/components/ui/`. Add more with the CLI rather than
  hand-rolling components:

  ```bash
  npx shadcn@latest add <component>
  ```

- Theme tokens (`--background`, `--foreground`, `--primary`, `--border`, …) are
  defined in `src/index.css`; customise them there, not with hard-coded colours.
- The `@/` alias maps to `src/` in `vite.config.ts` and both tsconfigs.

## Dark mode

- `ThemeProvider` toggles the `dark` / `light` class on `<html>`, syncs
  `color-scheme` and `theme-color`, persists the preference in
  `localStorage['curiomiles.theme']`, and follows OS changes in System mode.
- `ModeToggle` (shadcn `Button` + `DropdownMenu`) switches between Light, Dark,
  and System.
- The inline script in `index.html` applies the saved class before paint to
  avoid a theme flash.
- Style both themes with shadcn tokens and Tailwind `dark:` variants; keep
  layouts responsive across mobile and desktop.

## Environment variables

Vite only exposes variables prefixed with `VITE_` to browser code. Never put
secrets in `.env` files.

| Variable                | Default                 | Purpose                                    |
| ----------------------- | ----------------------- | ------------------------------------------ |
| `VITE_API_BASE_URL`     | `/api/v1`               | Browser-facing API base path               |
| `VITE_PROXY_TARGET`     | `http://localhost:4000` | Backend origin used by the Vite dev proxy  |
| `VITE_GOOGLE_CLIENT_ID` | —                       | Google OAuth Web client ID for SSO sign-in |

## Deployment (Vercel)

- Build command: `npm run build`; output directory: `dist/`.
- `vercel.json` rewrites non-file routes to `/index.html` so client-side routes
  resolve on refresh.
- Set `VITE_API_BASE_URL` (and any future `VITE_` variables) in Project
  Settings → Environment Variables; they are baked in at build time, so redeploy
  after changing them.

## Destination module

The sidebar includes a **Destination** section (Overview, Explore, All Places,
My Destinations, Categories, Import Management) gated by the existing
permission/RBAC UI. Explore and the destination create/edit workflow use
Leaflet with OpenStreetMap tiles and marker clustering; no map API key is
required. Optional tile provider overrides live in `.env.local`:

```bash
# VITE_MAP_TILE_URL=https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png
# VITE_MAP_ATTRIBUTION=&copy; OpenStreetMap contributors
```

Destination pages use the existing API client (`Bearer` token, unified error
handling), shadcn/ui components, light/dark theme, responsive layout, and the
existing sidebar/layout shell.
