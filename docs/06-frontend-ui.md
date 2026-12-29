# 6. Frontend: UI, Pages and Components

**Project:** Meda Garage · **Status:** Final draft v1.2 (for review, updated with owner decision D-39: 3-step merchant wizard) · **Date:** 29 Dec 2026
**Phase:** P1 for the screens in 6.4.1 to 6.4.4 and the components in 6.7. P2 screens are in 6.4.5 and are not built in P1.
**Depends on:** 3. Use Cases, 5. API · SRS section 2 and section 8 (design vs PRD problems)
**Feeds into:** 7. Folder structure, 8. Function spec (frontend hooks), 9. Test plan (frontend)

---

## 6.0 Source of truth for design, and the gap

**Design source:** Figma file "Meda Garage V1 (Copy)" (node 0-1).

> **Design status (updated 29 Dec 2026):** The eight design exports (Sections 1 to 8) were read in full. They cover the merchant onboarding wizard, the customer home, search, product detail, cart and checkout, the mechanic, garage and car-wash flows, the merchant dashboard, History and the New Order card. The live Figma file still cannot be opened by the tool (automated access is blocked), and the exports carry no exact colour values, font names or spacing. **Still needed:** a Figma Variables export (colours, type, spacing, radius) and the Figma frame ID for each screen key in 6.4. Every `VERIFY` marker in this doc stays open until then.

**Rule:** When this doc and Figma disagree, Figma wins for visual style. This doc wins for behaviour, states and rules. Disagreements on behaviour go back to the SRS (decision log), not into code.

---

## 6.1 Apps and surfaces

| App                      | Users                                                      | Platform                                    | Routes or screens                    | Phase      |
| ------------------------ | ---------------------------------------------------------- | ------------------------------------------- | ------------------------------------ | ---------- |
| Meda Garage Customer     | Customer                                                   | Android first (NFR-56), mobile web fallback | About 35 screens                     | P1         |
| Meda Garage Merchant     | Spare Part Supplier and staff                              | Android first                               | About 30 screens                     | P1         |
| Meda Garage Rider        | Rider                                                      | Android first (rugged, low RAM)             | About 15 screens                     | P1         |
| Meda Garage Admin (web)  | Admin, Super admin, Ops, Finance, Call center, Field agent | Web, desktop first, 360 px min (NFR-57)     | About 40 screens                     | P1         |
| Meda Garage Web (public) | Anyone                                                     | Web                                         | Landing, legal pages, search preview | P1 (legal) |

Decision needed (D-13): one mobile app with roles, or three apps (SRS open question 9). This doc assumes **one mobile codebase with three role-based shells**. It shares components and reduces build time. Each shell has its own navigation and its own bundle size check (NFR-04).

---

## 6.2 Design system rules (apply everywhere)

### 6.2.1 Tokens (VERIFY against Figma Variables)

| Token                                                  | Purpose                                                 | Value                                         | Status       |
| ------------------------------------------------------ | ------------------------------------------------------- | --------------------------------------------- | ------------ |
| `color.brand.primary`                                  | Main buttons, links, active nav                         | VERIFY                                        | Figma        |
| `color.brand.primaryText`                              | Text on primary                                         | VERIFY, must pass 4.5:1                       | Figma        |
| `color.surface.default`                                | Page background                                         | VERIFY                                        | Figma        |
| `color.surface.raised`                                 | Cards                                                   | VERIFY                                        | Figma        |
| `color.text.primary`                                   | Body text                                               | VERIFY, 4.5:1 on surface                      | Figma        |
| `color.text.secondary`                                 | Helper text                                             | VERIFY, 4.5:1                                 | Figma        |
| `color.status.success` / `warning` / `danger` / `info` | Status                                                  | VERIFY, never colour alone (NFR-45)           | Figma        |
| `color.status.pending`                                 | Pending verification, awaiting payment                  | VERIFY                                        | Figma        |
| `font.family.latin`                                    | UI text                                                 | VERIFY                                        | Figma        |
| `font.family.ethiopic`                                 | Amharic text                                            | VERIFY, must include Ethiopic glyphs (NFR-43) | Figma, check |
| `space.1` to `space.8`                                 | 4, 8, 12, 16, 24, 32, 40, 48 px scale                   | Proposed                                      | Confirm      |
| `radius.sm/md/lg`                                      | Corners                                                 | VERIFY                                        | Figma        |
| `touch.min`                                            | Touch target                                            | 48 × 48 dp (NFR-42)                           | Rule         |
| `gap.actions`                                          | Space between adjacent actions (e.g. Reject and Accept) | 8 dp minimum (NFR-42)                         | Rule         |

**Known contrast risks from the SRS (NFR-41):** white text on the purple gradient, and light purple labels. Check each one with a contrast tool before use. If it fails, darken the background, not the text size.

### 6.2.2 Typography and text scale

- Body text: at least 16 px equivalent on mobile. Labels: 14 px minimum. Never below 12 px.
- Text must scale to 200 percent of system font size without clipping or overlap (NFR-43). Test with the largest system setting.
- Amharic text is often taller. Allow 30 percent extra length in every label (NFR-54).
- Numbers: tabular figures in price and stock fields so columns line up.

### 6.2.3 Money, dates, phone and plate formats

| Data           | Display rule                                                                   | Example              |
| -------------- | ------------------------------------------------------------------------------ | -------------------- |
| Money          | ETB, thousands separator, 2 decimals, from santim (÷ 100)                      | `2,352.96 ETB`       |
| Negative money | Minus sign plus text in statements                                             | `−120.00 ETB`        |
| Percent        | Whole numbers for discounts (0 to 90)                                          | `20% off`            |
| Stock          | "12 left" or "Out of stock" (never just a number alone)                        | `12 left`            |
| Date           | Gregorian, time zone Africa/Addis_Ababa (FR-051)                               | `29 Dec 2026, 14:30` |
| Relative time  | "5 min ago", not "5 mins ago" in Amharic copy                                  | Use translation keys |
| Phone          | E.164 stored. Shown as `+251 91 234 5678`. Masked in lists: `+251 9•• ••• 678` |                      |
| Plate          | `ET 123-ABCD` pattern (FR-042)                                                 |                      |
| Order number   | Monospace, copy button                                                         | `MG-261228-0001`     |

### 6.2.4 Motion and feedback

- Respect "reduce motion" (NFR-48). Skeleton loaders replace spinners for lists (NFR-03).
- No flashing content above 3 times per second (NFR-48).
- Every button shows a loading state after tap and is disabled until the server responds (FR-136).

### 6.2.5 Icons and labels

- Every icon-only control has a text label for screen readers (NFR-44): bell, search, filter, heart, share, bottom nav.
- Bottom navigation icons also get a visible text label (NFR-44).
- Status uses text plus icon, never colour alone (NFR-45). Example: order status chip shows an icon and the word "Accepted".

### 6.2.6 Touch and layout

- Touch targets 48 × 48 dp minimum (NFR-42).
- Bottom action bars respect the safe area (home indicator).
- Layouts tested at 360 px width (smallest common Android), and at 320 px for web tables with horizontal scroll.

---

## 6.3 Screen states (required for every screen)

From checklist 4.1 and NFR-52. Each screen in 6.4 must define every state below. A missing state is a bug, not a missing feature.

| State                   | What the user sees                                                 | Rule                                                       |
| ----------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------- |
| First open              | Skeleton or intro                                                  | Never a blank white screen                                 |
| Loading                 | Skeleton loaders                                                   | Show within 300 ms; long waits show progress text          |
| Empty                   | Friendly message, one clear next step                              | Example: "No orders yet. Find a part."                     |
| Success                 | Content plus a confirmation where needed                           |                                                            |
| Partial success         | Summary: "8 imported, 2 need fixing"                               | Used for bulk import (SC-12)                               |
| Error (field)           | Message next to the field, focus moves to the first error (NFR-46) |                                                            |
| Error (screen)          | What happened, what to do, retry button                            | Uses the error table in 6.6                                |
| Offline or reconnecting | Banner "You are offline" plus cached data                          | Critical actions are disabled with an explanation (NFR-59) |
| Not found               | "This item is no longer available" and a way back                  | SC-15                                                      |
| Access denied           | Reason and next step (contact support)                             | FR-036                                                     |
| Session expired         | Keep form data and cart, ask to sign in, return to the same place  | SC-01                                                      |
| Maintenance             | Message from the server, in the user's language                    | FR-230, SC-47                                              |
| Under review            | "We will review within [X] hours"                                  | Merchant pending (FR-071)                                  |

---

## 6.4 Page inventory

Routes are web routes for the admin dashboard. Mobile screens use the same names as route keys (for example `orders.detail`).

### 6.4.1 Customer app

| Screen key       | Route                 | Access                | UC           | Notes                                                                                                        | Phase |
| ---------------- | --------------------- | --------------------- | ------------ | ------------------------------------------------------------------------------------------------------------ | ----- |
| splash           | `/`                   | Public                | UC-01        | Language choice on first run (FR-050)                                                                        | P1    |
| signin           | `/sign-in`            | Public                | UC-01        | Phone + password, OTP option, Google, Facebook                                                               | P1    |
| otp              | `/sign-in/otp`        | Public                | UC-01        | 6 boxes, SMS auto-fill, 60 s resend timer                                                                    | P1    |
| register         | `/sign-up`            | Public                | UC-01        | Name, phone, role (Customer or Supplier), password, consents                                                 | P1    |
| consent-blocking | `/terms-update`       | Signed in             | UC-01        | Blocking re-accept screen (FR-252)                                                                           | P1    |
| forgot           | `/password/forgot`    | Public                | UC-02        | Sends OTP                                                                                                    | P1    |
| reset            | `/password/reset`     | Public (token)        | UC-02        | New password                                                                                                 | P1    |
| home             | `/home`               | Public                | UC-05        | Category tiles, special offers, top-rated parts                                                              | P1    |
| search           | `/search?q=`          | Public                | UC-05        | Results, filters, sort, vehicle chip                                                                         | P1    |
| filters          | sheet on search       | Public                | UC-05        | FR-107                                                                                                       | P1    |
| vehicle-picker   | sheet                 | Customer              | UC-05        | Saved vehicles, "one-off vehicle"                                                                            | P1    |
| part             | `/parts/:id`          | Public                | UC-05        | The catalog part with all shops that sell it (`GET /parts/:id`)                                              | P1    |
| product          | `/listings/:id`       | Public                | UC-05        | One shop's offer. Tabs: Detail, Features, Warranty (return policy in P1), Reviews. Data: `GET /listings/:id` | P1    |
| compare          | `/parts/:id/compare`  | Public                | UC-05        | Same part across shops                                                                                       | P1    |
| shop             | `/shops/:id`          | Public                | UC-05        | Phone and exact address only after acceptance (FR-058)                                                       | P1    |
| cart             | `/cart`               | Customer              | UC-06        | One shop only (FR-125)                                                                                       | P1    |
| checkout         | `/checkout`           | Customer              | UC-06        | Address, delivery or pickup, payment, summary                                                                | P1    |
| address-edit     | `/addresses/new`      | Customer              | UC-06        | Map pin, landmark                                                                                            | P1    |
| payment-status   | `/payments/:id`       | Customer              | UC-06        | Paid, Failed, Pending (FR-135)                                                                               | P1    |
| order-success    | `/orders/:id/created` | Customer              | UC-06        | "Order successfully created" (FR-137)                                                                        | P1    |
| orders           | `/orders`             | Customer              | UC-06        | Filters by status and date                                                                                   | P1    |
| order-detail     | `/orders/:id`         | Customer              | UC-06, UC-08 | Timeline, rider contact, delivery code (buyer only)                                                          | P1    |
| receipt          | `/orders/:id/receipt` | Customer              | UC-09        | PDF or image share                                                                                           | P1    |
| return-new       | `/orders/:id/return`  | Customer              | UC-10        | Reason, 1 to 5 photos                                                                                        | P1    |
| review           | `/orders/:id/review`  | Customer              | UC-11        | Merchant and rider ratings                                                                                   | P1    |
| favourites       | `/favourites`         | Customer              | UC-05        | Parts and shops                                                                                              | P1    |
| addresses        | `/settings/addresses` | Customer              | UC-06        | Address book                                                                                                 | P1    |
| vehicles         | `/settings/vehicles`  | Customer              | UC-05        | Saved vehicles                                                                                               | P1    |
| notifications    | `/notifications`      | Signed in             | UC-12        | Unread badge                                                                                                 | P1    |
| settings         | `/settings`           | Signed in             | UC-02        | Account, security, language, theme, notifications                                                            | P1    |
| security         | `/settings/security`  | Signed in             | UC-02        | Change password, phone, sessions, login history, MFA (optional)                                              | P1    |
| sessions         | `/settings/sessions`  | Signed in             | UC-02        | Device list, revoke (FR-029)                                                                                 | P1    |
| privacy          | `/settings/privacy`   | Signed in             | UC-16        | Export, delete account (FR-044 to FR-048)                                                                    | P1    |
| legal            | `/legal/:doc`         | Public                | UC-01        | Terms, Privacy, Returns, Prohibited items (FR-258)                                                           | P1    |
| help             | `/help`               | Public                | —            | FAQ, call center, chat-less (NFR-53)                                                                         | P1    |
| offline          | overlay               | All                   | —            | Banner and cached views                                                                                      | P1    |
| maintenance      | full screen           | All                   | —            | FR-230                                                                                                       | P1    |
| update-required  | full screen           | All                   | —            | APP_UPDATE_REQUIRED (NFR-66)                                                                                 | P1    |
| not-found        | `*`                   | Public                | —            | Useful page with search and home link                                                                        | P1    |
| delivery-code    | `/orders/:id/code`    | Customer (buyer)      | UC-08        | Shows the 4-digit delivery code (FR-167), "Send again by SMS" (FR-288)                                       | P1    |
| pickup-code      | `/orders/:id/pickup`  | Customer (buyer)      | UC-06        | Pickup code and shop address after `ready_for_pickup` (FR-287)                                               | P1    |
| blocked-users    | `/settings/blocked`   | Signed in             | UC-11        | List and unblock (FR-057)                                                                                    | P1    |
| email            | `/settings/email`     | Signed in             | UC-02        | Add, verify, remove email (FR-031)                                                                           | P1    |
| consents         | `/settings/consents`  | Signed in             | UC-16        | Marketing, location, analytics switches; withdraw any time (FR-254)                                          | P1    |
| my-reports       | `/settings/reports`   | Signed in             | UC-11        | Status of my reports (FR-197)                                                                                | P1    |
| returns          | `/returns`            | Customer              | UC-10        | My returns and their status (FR-183)                                                                         | P1    |
| recently-viewed  | `/recent`             | Customer              | UC-05        | FR-114                                                                                                       | P1    |
| social-complete  | `/sign-up/social`     | Public (social token) | UC-01        | Phone + OTP after Google or Facebook sign-up (FR-017)                                                        | P1    |
| account-frozen   | full screen           | Signed in             | UC-02        | Recycled-number review message and support (FR-289)                                                          | P1    |

### 6.4.2 Merchant app

| Screen key      | Route               | Access   | UC           | Notes                                                                                                                                                                                                              | Phase |
| --------------- | ------------------- | -------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- |
| merchant-signup | role = Supplier     | Public   | UC-03        | Same as customer register, role preselected                                                                                                                                                                        | P1    |
| onboard-1       | `/onboard/business` | Merchant | UC-03        | Step 1 of 3. Business name, TIN, owner name, phone (prefilled), optional email, licence upload                                                                                                                     | P1    |
| onboard-2       | `/onboard/shop`     | Merchant | UC-03        | Step 2 of 3. Map pin first (fills address), sub-city, woreda, pickup and delivery toggle; working hours pre-filled Mon–Sat 08:30–18:00 with "Change" link (unique days, "24 hours", urgent toggle); one shop photo | P1    |
| onboard-3       | `/onboard/review`   | Merchant | UC-03        | Step 3 of 3. Summary with "Edit" links, Merchant Agreement (scroll to end, tick), Complete                                                                                                                         | P1    |
| pending         | `/onboard/pending`  | Merchant | UC-03        | "We will review within X hours", resubmit if rejected. Shows "Add your first part" so the merchant can list parts while waiting                                                                                    | P1    |
| dashboard       | `/dashboard`        | Merchant | UC-04        | Quick stats (Today, Week, Month), availability toggle, added parts                                                                                                                                                 | P1    |
| new-orders      | `/orders/new`       | Merchant | UC-07        | Countdown per order                                                                                                                                                                                                | P1    |
| order-detail    | `/orders/:id`       | Merchant | UC-07, UC-08 | Accept, reject with reason, handed over, rider code                                                                                                                                                                | P1    |
| orders          | `/orders`           | Merchant | UC-07        | History with filters and search by order number                                                                                                                                                                    | P1    |
| listings        | `/parts`            | Merchant | UC-04        | List, search, filters, bulk actions                                                                                                                                                                                | P1    |
| part-new        | `/parts/new`        | Merchant | UC-04        | Photo-first entry (FR-085)                                                                                                                                                                                         | P1    |
| part-edit       | `/parts/:id/edit`   | Merchant | UC-04        | Version field, history                                                                                                                                                                                             | P1    |
| bulk-import     | `/parts/import`     | Merchant | UC-04        | Upload, row report, fix-and-retry file                                                                                                                                                                             | P1    |
| stock-alerts    | `/parts/stock`      | Merchant | UC-04        | Low stock, stale stock (FR-093, FR-095)                                                                                                                                                                            | P1    |
| returns         | `/returns`          | Merchant | UC-10        | Respond within 12 h                                                                                                                                                                                                | P1    |
| reviews         | `/reviews`          | Merchant | UC-11        | Reply once                                                                                                                                                                                                         | P1    |
| statements      | `/statements`       | Merchant | UC-15        | Period, CSV and PDF (FR-103)                                                                                                                                                                                       | P1    |
| payouts         | `/payouts`          | Merchant | UC-09        | Payout account, hold notice                                                                                                                                                                                        | P1    |
| staff           | `/settings/staff`   | Owner    | UC-03        | Staff list, add, remove                                                                                                                                                                                            | P1    |
| shop-settings   | `/settings/shop`    | Merchant | UC-03        | Edit details, re-verify notice (FR-078)                                                                                                                                                                            | P1    |
| notifications   | `/notifications`    | Merchant | UC-12        | Same centre as customer                                                                                                                                                                                            | P1    |
| settings        | `/settings`         | Merchant | UC-02        | Same as customer, plus MFA (FR-034)                                                                                                                                                                                | P1    |

### 6.4.3 Rider app

| Screen key         | Route             | Access | UC    | Notes                                                   | Phase |
| ------------------ | ----------------- | ------ | ----- | ------------------------------------------------------- | ----- |
| rider-signin       | `/sign-in`        | Rider  | UC-08 | Phone + password, OTP (staff rules apply if MFA on)     | P1    |
| rider-home         | `/home`           | Rider  | UC-08 | Online or offline switch, earnings today, cash held     | P1    |
| offer              | sheet over home   | Rider  | UC-08 | 2-minute countdown, accept or decline                   | P1    |
| job                | `/jobs/current`   | Rider  | UC-08 | Map, pickup, drop, steps, navigation buttons            | P1    |
| job-handover       | step on job       | Rider  | UC-08 | Merchant hand-over or rider code (FR-153, FR-166)       | P1    |
| job-code           | step on job       | Rider  | UC-08 | 4-digit delivery code, lock after 5 wrong               | P1    |
| job-cash           | step on job       | Rider  | UC-09 | COD collected amount, reason if different               | P1    |
| job-unreachable    | sheet             | Rider  | UC-08 | After 10 minutes and 3 logged calls                     | P1    |
| job-issue          | sheet             | Rider  | UC-08 | Issue type, optional photo                              | P1    |
| earnings           | `/earnings`       | Rider  | UC-09 | Today, week, completed jobs                             | P1    |
| cash               | `/cash`           | Rider  | UC-09 | Cash held, limit, deposit history                       | P1    |
| queue              | banner            | Rider  | UC-08 | "3 updates waiting to sync" (FR-182)                    | P1    |
| location-indicator | persistent banner | Rider  | UC-08 | "Your location is shared while you are online" (FR-173) | P1    |
| notifications      | `/notifications`  | Rider  | UC-12 |                                                         | P1    |
| settings           | `/settings`       | Rider  | UC-02 | Same as customer                                        | P1    |

### 6.4.4 Admin, finance, ops and call center (web)

| Screen key         | Route                     | Role                               | UC           | Notes                                                                              | Phase |
| ------------------ | ------------------------- | ---------------------------------- | ------------ | ---------------------------------------------------------------------------------- | ----- |
| admin-login        | `/login`                  | All staff                          | UC-13        | Password, then TOTP step (FR-033)                                                  | P1    |
| mfa-setup          | `/mfa/setup`              | All staff                          | UC-13        | Shows recovery codes once                                                          | P1    |
| overview           | `/`                       | Admin                              | UC-13        | Orders today, GMV, merchants, acceptance, delivery time, disputes, rating (FR-209) | P1    |
| merchants          | `/merchants`              | Admin                              | UC-03        | Queue by status, approve, reject, request info                                     | P1    |
| merchant-detail    | `/merchants/:id`          | Admin                              | UC-03        | Documents (signed URLs), TIN duplicate flag                                        | P1    |
| riders             | `/riders`                 | Admin                              | UC-13        | Create, approve, suspend                                                           | P1    |
| orders             | `/orders`                 | Admin, Ops                         | UC-13        | Search, status, cancel, refund (reason)                                            | P1    |
| dispatch           | `/dispatch`               | Ops                                | UC-08        | Unassigned orders, riders on map, assign and reassign                              | P1    |
| disputes           | `/disputes`               | Admin                              | UC-10        | SLA timers, overdue first (FR-213)                                                 | P1    |
| moderation         | `/moderation`             | Admin                              | UC-13        | Parts, photos, reviews, reports (FR-232)                                           | P1    |
| users              | `/users`                  | Admin                              | UC-13        | Search, status, unlock, reason                                                     | P1    |
| user-detail        | `/users/:id`              | Admin                              | UC-13        | Audit of this user, sessions                                                       | P1    |
| config             | `/config`                 | Admin, Super admin                 | UC-13        | Versioned settings with effective date (FR-214, FR-215)                            | P1    |
| zones              | `/zones`                  | Admin                              | UC-13        | Draw polygon, fee preview (FR-233)                                                 | P1    |
| feature-flags      | `/flags`                  | Super admin                        | UC-13        | P2 flags per city and role (FR-231)                                                | P1    |
| announcements      | `/announcements`          | Admin                              | UC-13        | Banner, maintenance (FR-230)                                                       | P1    |
| fitment            | `/fitment`                | Admin                              | UC-13        | Import CSV, versions, corrections (FR-122)                                         | P1    |
| reports            | `/reports`                | Admin, Finance                     | UC-13, UC-15 | Filters and CSV (FR-216)                                                           | P1    |
| audit              | `/audit`                  | Admin (read), Super admin (export) | UC-13        | Searchable log (FR-217)                                                            | P1    |
| sms                | `/sms`                    | Admin                              | UC-13        | Failed SMS report, resend (NFR-70)                                                 | P1    |
| go-no-go           | `/go-no-go`               | Admin                              | UC-13        | 7 metrics vs targets, updated daily (FR-235)                                       | P1    |
| jobs               | `/jobs`                   | Super admin                        | UC-13        | Dead letters, retry (NFR-10)                                                       | P1    |
| finance-recon      | `/finance/reconciliation` | Finance                            | UC-15        | Daily cash per rider (FR-225)                                                      | P1    |
| finance-deposits   | `/finance/deposits`       | Finance                            | UC-15        | Record deposit (FR-172)                                                            | P1    |
| finance-payouts    | `/finance/payouts`        | Finance                            | UC-15        | Batch, approve (four-eyes), export, mark paid                                      | P1    |
| finance-refunds    | `/finance/refunds`        | Finance                            | UC-15        | Queue, four-eyes, exceptions                                                       | P1    |
| finance-commission | `/finance/commission`     | Finance                            | UC-15        | Monthly per merchant                                                               | P1    |
| agent-search       | `/agent`                  | Call center                        | UC-14        | Find by phone, name, order number                                                  | P1    |
| agent-order        | `/agent/orders/new`       | Call center                        | UC-14        | Assisted order                                                                     | P1    |
| agent-calls        | `/agent/calls`            | Call center                        | UC-14        | Call log and notes                                                                 | P1    |
| field-shop         | `/field/shops/new`        | Field agent                        | UC-17        | Create merchant draft, OTP consent, photos                                         | P1    |

---

### 6.4.5 Phase 2 screens (designed, not built in P1)

Shown in the design, hidden behind feature flags (FR-231). Build only after the go decision.

| Screen key                | Route                                             | Access             | UC    | Notes                                                                             | Phase |
| ------------------------- | ------------------------------------------------- | ------------------ | ----- | --------------------------------------------------------------------------------- | ----- |
| provider-home-tabs        | Home category tabs for Mechanic, Garage, Car Wash | Public             | UC-18 | Tiles and "Find a Mechanic" banner, FR-106                                        | P2    |
| provider-list             | `/providers?type=`                                | Public             | UC-18 | Top rated by type, with price range and availability                              | P2    |
| provider-detail           | `/providers/:id`                                  | Public             | UC-18 | Tabs About, Services, Gallery, Reviews; "View on map"; demo video                 | P2    |
| provider-contact          | sheet                                             | Public             | UC-18 | Masked call (NFR-34), "Calling..." state                                          | P2    |
| booking-vehicle           | `/book/vehicle`                                   | Customer           | UC-18 | Select vehicle or add vehicle                                                     | P2    |
| booking-services          | `/book/services`                                  | Customer           | UC-18 | Multi-select services                                                             | P2    |
| booking-slot              | `/book/slot`                                      | Customer           | UC-18 | Service type (Pick-up, Self-service, Mobile / On spot), date, time, address, note | P2    |
| provider-onboard-services | `/onboard/services`                               | Provider           | UC-18 | Engine, Brake, Electrical (type chips), description, duration, price range        | P2    |
| provider-onboard-hours    | `/onboard/hours`                                  | Provider           | UC-18 | Max cars per day, urgent repairs toggle                                           | P2    |
| booking-request           | `/bookings/new` (merchant side)                   | Provider           | UC-18 | Accept or reject with countdown                                                   | P2    |
| booking-history           | `/bookings`                                       | Customer, Provider | UC-18 | Pending, Completed, Rejected, Pending states                                      | P2    |
| escrow-status             | block on order detail                             | Customer           | UC-19 | "Escrow service applicable" label                                                 | P2    |
| warranty-claim            | `/orders/:id/warranty`                            | Customer           | UC-19 | Claim flow with evidence                                                          | P2    |
| fleet-home                | `/fleet`                                          | Fleet manager      | UC-20 | Company dashboard, bulk order                                                     | P2    |

## 6.5 Page detail (key pages)

Each page below lists: purpose, layout (top to bottom), components, data, form rules, states, and accessibility notes. Pages not listed here follow the same pattern and are added before build.

### 6.5.1 Sign-in (customer, merchant, rider)

- **Purpose:** Let a user sign in by phone and password, or by phone and OTP, or by Google or Facebook.
- **Layout:** Logo; language switch (English, Amharic); phone field; password field with show/hide; "Remember me" (sign-in only, not on sign-up, SRS section 8 item 13); primary button "Sign in"; secondary "Get OTP instead"; divider; Google and Facebook buttons; "Create account" link; "Forgot password" link.
- **Components:** `PhoneInput`, `PasswordInput`, `Checkbox`, `PrimaryButton`, `SocialSignInButton`.
- **Data and hooks:** `useSignIn` → `POST /auth/login/password`. `useRequestOtp` → `POST /auth/otp/request`. `useSocialSignIn` → `POST /auth/social/*`.
- **Form rules:**
  - Phone: accepts local and E.164 formats (FR-001). Other formats: "Enter a valid Ethiopian mobile number" (FR-002).
  - Password: required. Not validated for strength on sign-in (only on sign-up).
- **States:** loading (button disabled), invalid credentials (same text for unknown number and wrong password, 401), locked (show time until unlock, 423), CAPTCHA (428, show widget), suspended (403, show reason and support), offline (banner, button disabled).
- **Accessibility:** Labels visible above fields. Error announced to screen reader. Focus goes to the first error. Social buttons have text, not only logos.
- **Security:** No password in logs or local storage. Show/hide toggle does not persist the value.

### 6.5.2 OTP entry

- **Purpose:** Verify the phone number by code.
- **Layout:** Title "Enter the 6-digit code sent to +251 9•• ••• 678"; six single-character boxes; resend button with 60-second countdown; "Get code by voice call" after 60 seconds (SC-06); "Change number" link.
- **Components:** `OtpInput` (six boxes, paste support, SMS auto-fill on Android), `CountdownButton`.
- **Data:** `POST /auth/otp/verify`. On wrong code, the boxes clear and focus returns to box 1. On success, go to the next step.
- **States:** expired (410 `OTP_EXPIRED`, "Code expired. Resend." ), used (410 `OTP_USED`), locked (423 `OTP_LOCKED`, show wait time), send limit (429 with `Retry-After`), SMS not arriving (after 60 s show help options, SC-06).
- **Accessibility:** Countdown announced at start and at 0, not every second (NFR-47). Each box has a label "Digit 1 of 6". Supports TalkBack. Paste fills all six.
- **Note:** SRS section 8 item 14 says the current design shows four boxes. Six boxes are required (FR-004).

### 6.5.3 Register

- **Purpose:** Create an account with a role, a password, and consents.
- **Layout:** Name; phone (prefilled from OTP step); role selector (two large cards: "I am a customer" and "I supply spare parts"), not a dropdown (SRS section 8 item 13); password with rules shown as a checklist that turns green; consents: Terms and Privacy as separate unticked checkboxes with links; "I am 18 or older" checkbox; primary "Sign up" disabled until all are ticked.
- **Form rules:** name min 2 characters; password 8+, one letter, one digit, not in common list (FR-010). Server error for common password is shown as a field error.
- **Data:** `POST /auth/register` with `verificationToken`.
- **States:** consent versions changed while on the form: show a notice and reload the current versions.
- **Accessibility:** Role cards are radio buttons with labels. Password rules are text, not only colour.

### 6.5.4 Home (customer)

- **Purpose:** Start a search, or browse by category.
- **Layout (top to bottom):** Search box with "Choose vehicle" chip showing the selected vehicle; category tiles (Spare Parts only in P1; Mechanic, Garage and Car Wash hidden unless P2 flag on, FR-106); "Special offers" carousel (only approved offers, FR-102); "Top rated parts"; "Recently viewed"; bottom navigation (Home, Search, Orders, Favourites, Account), each with text label.
- **Data:** `GET /home` (one call, cached for 60 seconds). Images use the thumbnail size (FR-240).
- **States:** skeleton grid, empty (no offers), offline (cached home with banner).
- **Performance:** First meaningful content under 2.5 s on 3G (NFR-03). Images lazy-loaded below the fold.

### 6.5.5 Search results

- **Purpose:** Find compatible parts quickly.
- **Layout:** Search input with suggestions and recent searches (FR-113); vehicle chip; "Filters" button with count; sort menu; result cards (photo, name, brand, price with discount, stock text, shop name, distance, rating or "New", "Fits your vehicle" badge only if verified); "Select model" banner if vehicle-specific parts are hidden (FR-108).
- **Data:** `GET /search` with cursor. Infinite scroll with a "Load more" button as fallback (SC-17).
- **States:** no results → suggestions, "Relax filters", "Request this part" (FR-115). Offline → cached last results.
- **Rules:** Out-of-stock items hidden unless the filter says otherwise (FR-123). Price shows discounted value with original crossed out (FR-083).

### 6.5.6 Product detail

- **Purpose:** Decide to buy from a shop.
- **Layout:** Photo carousel with dots and swipe, plus a non-swipe fallback (prev and next buttons); title, brand, condition chip (text); price block (original, discounted, % badge); stock text; options (size, season) with required choice (FR-118); quantity stepper; "Add to cart" (disabled until options chosen); shop card (name, verified badge, rating or "New", distance, "View shop"); tabs: Product Detail, Features, Warranty (shows return policy in P1, FR-120), Reviews.
- **Components:** `ImageCarousel`, `PriceText`, `StatusChip`, `Stepper`, `OptionPicker`, `ShopCard`, `TabBar`.
- **Route:** `/listings/:id` (one shop's offer). The part page `/parts/:id` lists all offers.
- **Data:** `GET /listings/:id`. Stock and price are rechecked at add to cart and at checkout (FR-127).
- **States:** out of stock (button replaced by "Out of stock" and "Notify me" is not in P1), removed listing (not-found screen), options not chosen.
- **Rules:** Do not show the merchant phone or exact address before acceptance (FR-058). Escrow label is not shown in P1 (FR-121).
- **Accessibility:** Carousel has labels "Photo 2 of 6". Price is read as "2,352.96 ETB, 20 percent off, was 2,941.20 ETB" (the same value the screen shows, 6.2.3).

### 6.5.7 Cart and checkout

- **Cart layout:** Shop name header (single shop); line items with quantity stepper, remove, select all, delete selected (FR-126); summary: items total, discount, subtotal, delivery fee, grand total (FR-128). Sticky bottom bar "Checkout (grand total)".
- **Cart rules:** Changed price, stock or removed item is highlighted before checkout (FR-127, SC-19). "Replace cart?" prompt when adding from another shop (FR-125).
- **Checkout layout:** Address card (add or change, default marked); delivery or pickup switch (pickup has a pickup code); delivery time estimate; payment method (COD with limit note, or Telebirr); summary; bottom button "Place order".
- **Button rule:** Disabled after the first tap until server reply (FR-136). Loading text "Placing your order…".
- **Idempotency key:** made **once when the checkout screen opens** (or when the cart or address changes) and reused on every retry of the same order, including after a timeout. A new key only after the user changes the cart, address or payment method. Never a new key per tap (doc 10, X-44).
- **Telebirr start failed (D-36):** the order exists but `checkoutUrl` is null. Show "Order saved. We could not open Telebirr." with "Try again" (`POST /payments/:id/start`) and "Pay on delivery" if COD is allowed.
- **States:** address outside zone (message and pickup offered, SC-35); COD limit (message and Telebirr offered); cart changed (confirm new totals, SC-19); session expired (keep cart, sign in, return, SC-01); network lost during submit (show "We are checking your order" and look up the last request, SC-23).
- **Accessibility:** Summary numbers have labels. Error focus moves to the first problem field.

### 6.5.8 Payment status (Telebirr return)

- **Purpose:** Show the true state after the payment provider returns the customer to the app.
- **States:** Paid → "Payment received" and link to order. Failed → "Payment failed. Try again or pay on delivery." (if COD allowed). Pending → "We are checking your payment" with auto re-check and a timer; after the set time, "Your order was cancelled. If you were charged, you will be refunded." (SC-25).
- **Data:** `GET /payments/:id`, `POST /payments/:id/recheck`. Re-check uses the server's `nextCheckAt`; polling stops when the screen is hidden and backs off to 60 s.

### 6.5.9 Merchant dashboard

- **Purpose:** See the shop state and act.
- **Layout:** Greeting with real date (SRS section 8 item 15, no hard-coded date); availability switch "Shop open / closed" with text, not colour only; "Quick stats" with segmented control Today, Week, Month; each stat shows value, % change with arrow and text ("Up 12%" / "Down 3%"); "New orders" card with count and link; "Added spare parts" with "Add spare part" button and "See all"; bottom navigation with labels.
- **Data:** `GET /shops/me/dashboard`. Uses shop-local time (FR-100, NFR-16).
- **States:** shop pending (dashboard replaced by "Under review" card), shop closed (orders blocked, message), no listings (empty state with add button).
- **Rules:** Negative change is shown in danger colour and with a down arrow, not colour alone (NFR-45, SRS section 8 item 15).

### 6.5.10 New order card (merchant)

- **Purpose:** Decide quickly, within the response window.
- **Layout:** Order number; countdown in mm:ss counting down from the configured window (SRS section 8 item 12, not 12:31 or larger than the window); buyer first name and area only; items list with quantity; delivery or pickup; distance; two buttons side by side: "Reject" and "Accept" with at least 8 dp between them (NFR-42).
- **Rules:** Reject asks for a reason in a sheet before it sends (NFR-51). Accept is blocked if stock is short; show which item and a button "Update stock".
- **Announcements:** Countdown is announced at start, at 50 percent, and at 1 minute left (NFR-47). Not every second.
- **Alerts:** Sound or vibration until opened or the window ends (FR-159). On Android, a foreground notification.

### 6.5.11 Rider job (step screen)

- **Purpose:** Guide the rider through the four steps with no mistakes.
- **Layout:** Map with pickup and drop pins and a route button for navigation apps (FR-164); the current step as a large button (for example "Arrived at shop"); progress steps listed with text; at the bottom, the buyer contact (masked phone with call button) and a report issue link.
- **Steps:** Arrived at shop → Picked up (needs hand-over) → Arrived at buyer → Delivered (needs 4-digit code). COD adds a cash step.
- **Code entry:** Six-box style is not used. Use a 4-box code entry with large keypad (rider may be outdoors). Wrong code shows attempts left. At 5, lock message and "Call operations" button (FR-167).
- **Offline:** Each step is queued and shows a small "Waiting to sync" tag. Steps still show in the right order (FR-182).
- **Touch:** Buttons 56 dp tall for gloves and bright sun (above the 48 dp minimum, NFR-42).

### 6.5.12 Admin: merchant approvals

- **Purpose:** Approve or reject merchants with a reason.
- **Layout:** Table with status tabs (Pending, Info requested, Rejected, Verified); columns: business name, TIN (masked after first 3 digits), submitted, waiting time, flags (duplicate TIN). Row opens detail with documents shown through signed links that expire in 15 minutes (FR-247).
- **Actions:** Approve (confirm dialog shows what changes, Verified badge, trial dates), Reject (reason required, visible to merchant), Request info (text required).
- **Rules:** Keyboard operable, table headers set (NFR-49). Document viewer has zoom and a text alternative.

### 6.5.13 Admin: dispatch board

- **Purpose:** Keep orders moving.
- **Layout:** Left: unassigned orders sorted by age, with a red mark for those over the escalation time (FR-175). Right: map of riders with status and last location, plus a list version for accessibility (the same data, not map only, NFR-49). Assign button opens a picker with reason for reassign (FR-174).
- **Data:** Polling every 15 seconds with backoff up to 60 s; paused while the tab is hidden; WebSocket later if needed. Rider locations are only shown while the rider is online (FR-173).

---

## 6.6 Error messages (by error type, from checklist section 6)

| Error type                                       | Message shown                                                                     | Next action                                   |
| ------------------------------------------------ | --------------------------------------------------------------------------------- | --------------------------------------------- |
| Network error                                    | "No internet connection. Check your connection and try again."                    | Retry button                                  |
| Timeout (15 s)                                   | "The request took too long. Try again."                                           | Retry, same idempotency key                   |
| Validation (400)                                 | Field-level message, e.g. "Enter at least 8 characters"                           | Fix field                                     |
| Unauthenticated (401)                            | "Please sign in again."                                                           | Sign-in, then return to same screen           |
| Forbidden (403)                                  | "You do not have access to this." + reason if any                                 | Contact support                               |
| Not found (404)                                  | "This item is no longer available."                                               | Back to list                                  |
| Conflict (409)                                   | Specific per code, e.g. "Your cart changed. Check the new total."                 | Show new state                                |
| Changed by someone else (409 `CHANGED_BY_OTHER`) | "Someone else changed this. Here is the latest version."                          | Reload, keep the user's unsaved input to copy |
| Gone (410)                                       | "This link has expired."                                                          | Ask for a new link or code                    |
| Business rule (422)                              | Specific per code, e.g. `INSUFFICIENT_STOCK`: "Only 2 left. Change the quantity." | Fix and retry                                 |
| CAPTCHA (428)                                    | Show the CAPTCHA widget                                                           | Solve, then retry                             |
| Provider down (502, 503 not maintenance)         | "Payment service is busy. Your order is saved."                                   | Try again later or other method               |
| Rate limit (429)                                 | "Too many tries. Wait X minutes."                                                 | Countdown                                     |
| Locked (423)                                     | "Account locked. Try again in X minutes."                                         | Countdown or support                          |
| Server error (500)                               | "Something went wrong on our side. Try again. Reference: [requestId]."            | Retry, support                                |
| Upload failure                                   | "Upload stopped. Retry or cancel."                                                | Resume or retry (FR-242)                      |
| Maintenance (503)                                | Server message                                                                    | Wait; retry after `Retry-After`               |
| App update (426)                                 | "Please update the app to continue."                                              | Store link                                    |

Copy in English and Amharic comes from the string table. No hard-coded text (NFR-54).

---

## 6.7 Shared components

| Component         | Location                    | Purpose                                    | Used on                           |
| ----------------- | --------------------------- | ------------------------------------------ | --------------------------------- |
| PhoneInput        | `components/forms/`         | E.164 normalise, format on blur            | Sign-in, register, address, agent |
| OtpInput          | `components/forms/`         | Six boxes, paste, autofill                 | OTP screens                       |
| DeliveryCodeInput | `components/rider/`         | 4 boxes, large keys, lock state            | Rider job                         |
| PasswordInput     | `components/forms/`         | Show and hide, rule checklist              | Sign-in, register, reset          |
| MoneyInput        | `components/forms/`         | Santim-safe entry, 2 decimals              | Listings, adjustments             |
| PriceText         | `components/money/`         | ETB formatting, original and discounted    | Cards, cart, receipts             |
| StatusChip        | `components/common/`        | Icon plus text status                      | Orders, shops, listings           |
| CountdownTimer    | `components/common/`        | Announces at checkpoints, not every second | Order response, OTP resend        |
| SkeletonList      | `components/common/`        | Loading placeholders                       | All lists                         |
| EmptyState        | `components/common/`        | Message and next step                      | All lists                         |
| ErrorState        | `components/common/`        | Error type and retry                       | All screens                       |
| OfflineBanner     | `components/common/`        | Offline and syncing status                 | All apps                          |
| ConfirmDialog     | `components/common/`        | Says what will change (NFR-51)             | Cancel, delete, reject, bulk      |
| UndoToast         | `components/common/`        | Reversible actions                         | Hide, archive                     |
| FileUploader      | `components/upload/`        | Progress, cancel, retry, resume            | Photos, licence, CSV              |
| ImageCarousel     | `components/media/`         | Labels, swipe plus buttons                 | Product, shop                     |
| StarRating        | `components/common/`        | Read and write, labelled                   | Reviews                           |
| OrderTimeline     | `components/orders/`        | Steps with time and actor                  | Order detail                      |
| DispatchMap       | `components/admin/`         | Map plus list fallback                     | Dispatch                          |
| ZoneEditor        | `components/admin/`         | Draw polygon, fee preview                  | Zones                             |
| AuditTable        | `components/admin/`         | Filter, paginate, export                   | Audit log                         |
| CursorList        | `components/common/`        | Cursor pagination                          | All long lists                    |
| NotificationItem  | `components/notifications/` | Read state, deep link                      | Notification centre               |
| MaskedPhone       | `components/common/`        | Masked display, call button                | Order, rider, agent               |

---

## 6.8 New hooks (from this doc, detail in doc 8)

| Hook              | Wraps                                                     | Purpose                                                                            |
| ----------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| useSignIn         | `POST /auth/login/password`                               | Mutation, sets session                                                             |
| useRequestOtp     | `POST /auth/otp/request`                                  | Mutation, starts resend timer                                                      |
| useVerifyOtp      | `POST /auth/otp/verify`                                   | Mutation                                                                           |
| useRegister       | `POST /auth/register`                                     | Mutation                                                                           |
| useSession        | `GET /users/me`                                           | Query, auth guard                                                                  |
| useHome           | `GET /home`                                               | Query, cached 60 s                                                                 |
| useSearch         | `GET /search`                                             | Infinite query, cursor                                                             |
| useListing        | `GET /listings/:id`                                       | Query                                                                              |
| useCart           | `GET /cart`, cart mutations                               | Query and optimistic update with rollback                                          |
| useQuote          | `POST /checkout/quote`                                    | Mutation, shows server totals                                                      |
| usePlaceOrder     | `POST /orders`                                            | Mutation. Idempotency key made once per checkout and reused on every retry (6.5.7) |
| useOrders         | `GET /orders`                                             | Infinite query                                                                     |
| useOrder          | `GET /orders/:id`                                         | Query, polls while active (stops when hidden, backoff to 60 s)                     |
| useShopOrders     | `GET /shop-orders`                                        | Query, polls every 10 s on New Order                                               |
| useAcceptOrder    | `POST /shop-orders/:id/accept`                            | Mutation, handles 409                                                              |
| useRiderJob       | `GET /rider/jobs/current`                                 | Query, plus offline queue                                                          |
| useRiderStep      | `POST /rider/jobs/:id/status`                             | Mutation, queued offline                                                           |
| useDeliveryCode   | `POST /rider/jobs/:id/delivery-code`                      | Mutation (rider enters code), no caching                                           |
| useMyDeliveryCode | `GET /orders/:id/delivery-code`, reissue                  | Query (buyer views code), no caching, not persisted offline                        |
| useUpload         | `POST /uploads`, signed PUT, `POST /uploads/:id/complete` | Resumable upload with progress                                                     |
| useAppConfig      | `GET /app-config`                                         | Query at start: flags, maintenance, minimum version                                |
| useStartPayment   | `POST /payments/:id/start`                                | Mutation, retry Telebirr start (D-36)                                              |
| useNotifications  | `GET /notifications`                                      | Infinite query                                                                     |
| useUnsavedChanges | Router guard                                              | Warns before leaving forms (checklist 4.3)                                         |
| useDraftAutosave  | Listing draft                                             | Saves every 30 s (FR-087)                                                          |

---

## 6.9 Design issues from SRS section 8, to fix in Figma before build

| #   | Issue (from SRS)                                                                                                                                                        | Fix in this doc                                                                                                                |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Features beyond P1 on screens                                                                                                                                           | Hidden behind flags (6.4, 6.5.4)                                                                                               |
| 2   | Terms screen copy from another product                                                                                                                                  | Replace with real text (SRS section 4)                                                                                         |
| 3   | Placeholder text about a clothing store                                                                                                                                 | Real hints and examples                                                                                                        |
| 4   | Availability step: repeated Wednesday, "24" ambiguous, "Maximum Car/Day"                                                                                                | Day picker with unique days and "24 hours" option inside onboard-2; "Maximum orders per day" moved to shop settings (optional) |
| 5   | TIN required in one flow, optional in another                                                                                                                           | One rule from legal. Spare parts requires TIN and licence (FR-062)                                                             |
| 6   | Inconsistent step names ("Product" vs "Gallery")                                                                                                                        | Use one name per step (6.4.2)                                                                                                  |
| 7   | 20 percent off 2,941.20 shown as 2,451                                                                                                                                  | Server computes. Correct value is 2,352.96 ETB (6.5.6)                                                                         |
| 8   | Cart totals differ between screens                                                                                                                                      | One formula (FR-128)                                                                                                           |
| 9   | Merged mechanic cart                                                                                                                                                    | Single shop in P1 (FR-125)                                                                                                     |
| 10  | Warranty chip and tab disagree; escrow label shown                                                                                                                      | P1 shows return policy; escrow hidden (FR-120, FR-121)                                                                         |
| 11  | Mechanic page with tyre text, "Item #" and wrong sample reviews                                                                                                         | Use correct fields and sample data                                                                                             |
| 12  | Countdown "12:31" larger than window                                                                                                                                    | mm:ss from configured window (6.5.10)                                                                                          |
| 13  | Remember me on sign-up; unclear role controls                                                                                                                           | Remember me on sign-in only; role cards (6.5.1, 6.5.3)                                                                         |
| 14  | Four OTP boxes                                                                                                                                                          | Six boxes (6.5.2)                                                                                                              |
| 15  | Hard-coded date, orange negative chips, unlabelled icons                                                                                                                | Real date, text plus icon, labelled nav (6.5.9)                                                                                |
| 16  | Mechanic, Garage, Car Wash tiles visible                                                                                                                                | Flag off in P1 (6.5.4)                                                                                                         |
| 17  | Missing screens: rider app, admin panel, dispatch, returns, tracking, notifications, settings, favourites, compare, addresses, empty and error states, payout statement | Added in 6.4. Empty and error states in 6.3                                                                                    |
| 18  | Google and Facebook on merchant sign-up                                                                                                                                 | Allowed, but phone still verified before use (FR-017)                                                                          |

---

### 6.9.1 Additional findings from the eight design exports (29 Dec 2026)

| #   | Where in design                    | Problem                                                                                                                                | Fix                                                                                                                      |
| --- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| D1  | Product, cart, mechanic cards      | "Birr" and "ETB" both used for money                                                                                                   | ETB everywhere (FR-052)                                                                                                  |
| D2  | Cart (3 lines)                     | Each line shows 3,450 Birr (3 lines = 10,350), but Items Total shows 47.15 ETB                                                         | Totals from the server only. Rebuild the design data.                                                                    |
| D3  | Cart summaries                     | Delivery shows 250 per line, then 25.83 in the summary. Total is 41.39 on one screen and 51.39 (with a 10 ETB mechanic fee) on another | One formula (FR-128). Mechanic fee is P2 only.                                                                           |
| D4  | Sign-in, sign-up, terms            | Brand shown as "Meda Garage" in the header, "AutoCare" in the tabs, and "AutoConnect" in the terms                                     | "Meda Garage" only (SRS 4.2). Rewrite the terms.                                                                         |
| D5  | Sign-in tagline                    | "mechanics, spare parts and car services" on the P1 screen                                                                             | P1 tagline names parts only. Service copy is P2.                                                                         |
| D6  | Checkout                           | "Product deliver within 30 min" and "Mechanic within 45 min"                                                                           | No SLA exists in the SRS (only the 3-hour KPI, FR-179). Show the zone estimate instead, unless Ops confirms the promise. |
| D7  | Supplier wizard, availability step | Working days "Monday, Wednesday, Wednesday" (duplicate)                                                                                | Unique days (FR-067)                                                                                                     |
| D8  | Supplier availability step         | "Maximum Car/Day" on a parts shop                                                                                                      | "Maximum orders per day" for suppliers                                                                                   |
| D9  | Supplier availability step         | "Accept Urgent Repairs"                                                                                                                | P1 wording: "Accept urgent orders" (FR-067). "Repairs" is P2.                                                            |
| D10 | Supplier product step              | Price "2,941.2" (one decimal) and "2,451 ETB" (no decimals)                                                                            | Two decimals everywhere (FR-052)                                                                                         |
| D11 | Supplier wizard                    | Wizard has Business Info, Location, Availability, Product, Terms. Garage Type field appears in the garage flow only.                   | Supplier wizard: 3 steps as in 6.4.2 (D-39). First product after the wizard. Garage Type is P2.                          |
| D12 | Product page                       | "Escrow Service Applicable" and "Fits Suzuki Swift" shown                                                                              | Escrow hidden in P1 (FR-121). "Fits" badge only when fitment is verified (FR-109).                                       |
| D13 | Product page                       | Warranty chip "3-month" vs "2 years or 40,000 km" in the Warranty tab                                                                  | P1 shows the return policy (FR-120). Warranty is P2.                                                                     |
| D14 | Customer bottom navigation         | Icons only, no labels                                                                                                                  | Visible labels (NFR-44)                                                                                                  |
| D15 | Merchant dashboard                 | "Added Services" label on a parts shop                                                                                                 | Label follows the role: "Added spare parts" (FR-101)                                                                     |
| D16 | Customer and merchant bottom nav   | Two different tab sets (History tab on customer screens, Orders on merchant)                                                           | Nav per app is fixed in 6.1. Check the labels against the spec.                                                          |
| D17 | Mechanic and garage screens        | "Book Service", Pick-up/Self-service and Mobile/On spot                                                                                | P2 only (FR-263 to FR-270)                                                                                               |
| D18 | Order cards                        | Countdown "12:31", larger than the 10-minute window                                                                                    | Already in 6.5.10 (mm:ss from config)                                                                                    |
| D19 | Review and product sample text     | Seat-cover reviews on a tyre product                                                                                                   | Use matching sample data before any demo                                                                                 |

## 6.10 Accessibility and localisation checklist (per screen, before merge)

- [ ] Contrast 4.5:1 for text and 3:1 for large text, checked with a tool (NFR-41).
- [ ] Touch targets 48 dp, 8 dp between adjacent actions (NFR-42).
- [ ] Text scales to 200 percent without clipping, including Amharic (NFR-43).
- [ ] Icon-only controls have labels (NFR-44).
- [ ] Status uses text and icon, not colour alone (NFR-45).
- [ ] Form errors are announced and focus goes to the first error (NFR-46).
- [ ] Countdowns announce at checkpoints only (NFR-47).
- [ ] Reduce motion respected; no flashing (NFR-48).
- [ ] Web: keyboard operable, visible focus, tables have headers (NFR-49).
- [ ] Every string comes from the translation table, 30 percent longer text fits (NFR-54).
- [ ] Money, date, phone formats match 6.2.3 (NFR-55).
- [ ] WCAG 2.2 (NFR-71): focus not hidden by sticky bars; drag actions have a tap option; targets at least 24 px (we use 48 dp); no re-entering data already given in the same flow; sign-in allows paste and password managers (no paste blocking in password or OTP fields).

---

## 6.11 Performance and offline rules (frontend)

| Rule                           | Target                                                                       | Source         |
| ------------------------------ | ---------------------------------------------------------------------------- | -------------- |
| Cold start on 2 GB Android 8   | Under 4 s                                                                    | NFR-03         |
| First meaningful content on 3G | Under 2.5 s with skeletons                                                   | NFR-03         |
| App install size               | Under 40 MB                                                                  | NFR-04         |
| Typical order session data     | Under 3 MB                                                                   | NFR-04         |
| Search response                | Under 2 s p95 on 4G                                                          | NFR-01, FR-105 |
| Photos                         | Product list images 30 KB or less; resized on device to 1600 px longest side | FR-240, FR-241 |
| Cached data                    | Last-viewed lists kept for offline view                                      | NFR-59         |
| Requests                       | Timeout 15 s with retry button; writes use idempotency keys                  | NFR-58         |
| Crash-free sessions            | 98 percent or more                                                           | NFR-61         |
| Core Web Vitals (web admin)    | Track LCP, INP and CLS (checklist 4.6)                                       | Checklist      |

---

## 6.12 Checklist check (production documentation checklist 2026)

- [ ] Every screen has first, loading, empty, success, partial, error, offline, not found, access denied, session expired and maintenance states (checklist 4.1, section 6.3).
- [ ] Public and protected routes defined; role-based routes defined (4.2).
- [ ] Direct links and back and forward handled; protected pages not shown after logout (4.2, SC-02).
- [ ] Forms: visible labels, validation on client and server, duplicate submit prevented (4.3, 6.5).
- [ ] Destructive actions confirm and explain (4.4, NFR-51).
- [ ] Focus returns after dialogs close (4.4).
- [ ] Responsive behaviour defined: 360 px phone, tablet, desktop (4.5, NFR-57).
- [ ] Accessibility target WCAG 2.2 AA (4.5, NFR-40, NFR-71, D-48).
- [ ] Performance targets and lazy loading defined (4.6, 6.11).
- [ ] Optimistic updates only where safe; rollback on server reject (4.6). Cart yes, payment never.
- [ ] Localisation and formats defined (4.7, 6.2.3).
- [ ] Analytics events have no personal data (4.7, FR-237).
- [ ] Frontend error reporting with request ID (4.7, NFR-60).
- [ ] Cookie banner on web (FR-256) and no tracking before consent.

---

## 6.13 Open decisions for this doc

**Status (29 Dec 2026):** the owner accepted every recommendation in this table. They are now decisions. Still open: the minimum payout amount (D-26, to be verified) and the Telebirr signature details (D-27, from the provider's spec).

| #    | Decision                                 | Recommendation                                                                                                |
| ---- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| D-13 | One mobile app with roles, or three apps | One codebase, three shells (6.1)                                                                              |
| D-14 | Mobile framework                         | React Native with Expo (matches the team's React skills; supports Android first). Accepted.                   |
| D-15 | Web framework                            | React 19 with Vite, Tailwind and shadcn/ui, same as the team's worksim stack. Accepted.                       |
| D-16 | Figma tokens                             | Export from Figma Variables before any component is built. Owner: designer.                                   |
| D-17 | Amharic copy                             | **Decided:** the owner writes and checks all Amharic text (app strings, SMS, push, legal pages) before pilot. |
| D-41 | Public web SEO                           | P1: share pages only (6.14). Indexed catalog and sitemap in P2.                                               |
| D-48 | Accessibility level                      | WCAG 2.2 AA.                                                                                                  |
| D-39 | Merchant wizard                          | **Decided:** 3 steps, "as simple as possible". Design must be updated from 6 steps.                           |

---

## 6.14 SEO and metadata (FR-284, FR-285, D-41)

Meda Garage is mainly a mobile app, so classic SEO is small in P1. But links are shared a lot (Telegram, WhatsApp, Facebook). A shared link must look good and open the app.

### 6.14.1 Share pages (P1)

| Page          | Route (web)     | Data                      | Purpose                                                        |
| ------------- | --------------- | ------------------------- | -------------------------------------------------------------- |
| Listing share | `/l/:listingId` | `GET /share/listings/:id` | Preview card for a shared product; "Open in app" or store link |
| Shop share    | `/s/:shopId`    | `GET /share/shops/:id`    | Preview card for a shared shop                                 |

Rules:

- Server-rendered HTML (not a blank JS page), so link previews work without running scripts.
- Tags on each page: `<title>` (part name, price, shop, "Meda Garage"), `<meta name="description">` (max 160 characters), `og:title`, `og:description`, `og:image` (1200 × 630, from the public photo variant), `og:url`, `og:type` = `product` or `website`, `og:locale` (`am_ET` or `en_US`), `twitter:card` = `summary_large_image`.
- `<link rel="canonical">` to the share URL. `<html lang="am">` or `lang="en"`; `hreflang` alternates for both languages.
- Product JSON-LD (`@type: Product` with `offers.price`, `priceCurrency: ETB`, `availability`) on the listing page (D-41).
- Never show the merchant phone, exact address or any customer data on a share page (FR-058).
- Removed or hidden listing: real 404 page with a "Search Meda Garage" link and `noindex`. Not a soft 200.

### 6.14.2 Deep links

- Android App Links: `/.well-known/assetlinks.json` on the share domain. iOS Universal Links: `apple-app-site-association` (when iOS ships).
- Links open the right screen in the app (`product`, `shop`). If the app is missing, the page shows the store link.

### 6.14.3 What must never be indexed

- Admin, finance, ops and call-center web apps: `<meta name="robots" content="noindex, nofollow">`, `X-Robots-Tag: noindex`, and `robots.txt` with `Disallow: /`.
- The API: `X-Robots-Tag: noindex` on every response (doc 5).
- Share pages: `noindex` in P1 (OG previews still work). Indexing only after the P2 decision (D-41).

### 6.14.4 Security headers for web pages

- `Content-Security-Policy` with `default-src 'self'`, no inline scripts, `frame-ancestors 'none'` (stops clickjacking of dashboards).
- `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security: max-age=31536000`.
- `Permissions-Policy`: allow `geolocation` only on screens that need it.

### 6.14.5 P2 (not built in P1)

Public, indexable catalog pages, `sitemap.xml`, category landing pages, and Core Web Vitals budgets for them.
