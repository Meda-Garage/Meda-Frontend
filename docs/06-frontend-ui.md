# 6. Frontend: UI, Pages and Components

**Project:** Meda Garage · **Status:** Final draft v1.3 (adds Figma token values, number and amount rules, and the web app spec in 6.15 to 6.19) · **Date:** 29 Dec 2026
**Phase:** P1 only (D-52). **Platform:** one responsive web app with role-based screens, for phone and desktop (D-51). There are no mobile apps.
**Depends on:** 3. Use Cases, 5. API · SRS section 2 and section 8 (design vs PRD problems)
**Feeds into:** the web app repo (Meda-Frontend). Doc 7, 8 and 9 cover the backend only (D-40). The web app's routes, folders, files, functions and tests are in this doc, sections 6.15 to 6.19.

**Change log v1.3 (29 Dec 2026):** web app only, every role, phone and desktop (D-51); Phase 1 only, old 6.4.5 removed (D-52); installable web app and rider offline queue (D-53); web push (D-54); Dispatcher and Buyers pages from the admin designs (D-55, D-56, 6.9.3); responsive rules (6.2.6); token values read from Figma Variables (6.2.1); Figma text styles (6.2.2); full number and amount rules (6.2.3); 14 new design findings (6.9.2); web route map (6.15), web folders and files (6.16), web functions W-01 to W-24 (6.17), web hooks per screen (6.18), web test plan and test IDs (6.19); API gaps found while mapping screens to doc 5 (6.20).

---

## 6.0 Source of truth for design, and the gap

**Design source:** Figma file "Meda Garage V1 (Copy)" (node 0-1).

> **Design status (updated 29 Dec 2026, second pass):** The live Figma file was read with the Figma tool: the page outline (2,301 text layers, every frame size) and the Variables on the Home and Checkout frames. The tool then hit the Starter plan limit, so the Components page and the remaining frames were not read. Results are in 6.2.1, 6.2.2 and 6.9.2. **Important:** the file has **mobile screens only** (375, 390 and 414 px wide frames: sign-in, home, product, checkout, mechanic, garage). The admin, ops, finance and staff pages now have **desktop designs** (Admin_Pages.pdf, 14 pages, findings in 6.9.3). Merchant, rider and buyer screens still have only phone designs: their desktop layouts follow the rules in 6.2.6.
>
> **First pass:** The eight design exports (Sections 1 to 8) were read in full. They cover the merchant onboarding wizard, the customer home, search, product detail, cart and checkout, the mechanic, garage and car-wash flows, the merchant dashboard, History and the New Order card. The live Figma file still cannot be opened by the tool (automated access is blocked), and the exports carry no exact colour values, font names or spacing. **Still needed:** a Figma Variables export (colours, type, spacing, radius) and the Figma frame ID for each screen key in 6.4. Every `VERIFY` marker in this doc stays open until then.

**Rule:** When this doc and Figma disagree, Figma wins for visual style. This doc wins for behaviour, states and rules. Disagreements on behaviour go back to the SRS (decision log), not into code.

---

## 6.1 One web app, role-based screens (D-51)

There is **one** web app. It runs in the browser on phones, tablets and desktops, and can be installed to the home screen (installable web app, FR-292). After sign-in it shows the screens of the user's role. There are no Android or iPhone apps and no app stores.

| Role (doc 4 `RoleAssignment`)      | Shown as                              | Home route after sign-in | Main device           | Screens (6.4)  |
| ---------------------------------- | ------------------------------------- | ------------------------ | --------------------- | -------------- |
| Anyone (not signed in)             | Visitor                               | `/`                      | Phone                 | 6.4.1 (public) |
| `customer`                         | Buyer (garage or vehicle owner, D-56) | `/`                      | Phone                 | 6.4.1          |
| `merchant_owner`, `merchant_staff` | Merchant                              | `/shop`                  | Phone and desktop     | 6.4.2          |
| `rider`                            | Rider                                 | `/rider`                 | Phone (installed app) | 6.4.3          |
| `admin_ops`                        | Admin, shown as **Dispatcher** on the dispatch desk (D-55) | `/admin` (dispatch desk `/ops/dispatch`) | Desktop | 6.4.4 |
| `super_admin`                      | Super admin                           | `/admin`                 | Desktop               | 6.4.4          |
| `finance`                          | Finance                               | `/finance`               | Desktop               | 6.4.4          |
| `call_center`                      | Call center                           | `/agent`                 | Desktop               | 6.4.4          |
| `field_agent`                      | Field agent                           | `/field`                 | Phone                 | 6.4.4          |

- A user with more than one role (for example a merchant who also buys) gets a role switcher in the account menu. Roles come from `GET /users/me` (`roles[]`, doc 5).
- Each role area is lazy-loaded, so a buyer never downloads staff code (6.11).
- The server checks the role on every request (FR-035). Hiding a link is never the only protection.
- Full route map: 6.15.

---

## 6.2 Design system rules (apply everywhere)

### 6.2.1 Tokens (VERIFY against Figma Variables)

| Token                                                  | Purpose                                                 | Value                                         | Status       |
| ------------------------------------------------------ | ------------------------------------------------------- | --------------------------------------------- | ------------ |
| `color.brand.primary`                                  | Main buttons, links, active nav                         | `#4E17A7` (Figma `01`). White text on it: 10.48:1, passes | Figma        |
| `color.brand.primaryText`                              | Text on primary                                         | `#FFFFFF` (Figma `04`)                        | Figma        |
| `color.brand.accent`                                   | Highlights, rating stars, promo badges (never text)    | `#FFC833` (Figma `Primary/Yellow`). As text on white: 1.55:1, **fails**. Use only as a background with `#111111` text (12.19:1) | Figma, rule  |
| `color.surface.default`                                | Page background                                         | `#FFFFFF` (Figma `Background/White`)          | Figma        |
| `color.surface.raised`                                 | Cards, selected rows                                    | `#EBF0FF` (Figma `Neutral/Light`)             | Figma        |
| `color.text.primary`                                   | Body text                                               | `#111111` (Figma `03`): 18.88:1               | Figma        |
| `color.text.heading`                                   | Headings on product and home screens                    | `#223263` (Figma `Neutral/Dark`): 12.32:1     | Figma        |
| `color.text.secondary`                                 | Helper text                                             | `#6A717B` (Figma `02`): 4.93:1, passes        | Figma        |
| `color.text.disabled`                                  | Placeholder and disabled text only                      | `#9098B1` (Figma `Neutral/Grey`): 2.87:1, **fails** for real text. Never use it for labels, prices or hints | Figma, rule  |
| `color.status.success`                                 | Delivered, paid, verified                               | `#00BE82` (Figma `Green/5`). White text on it: 2.42:1, **fails**. Use as icon or border colour with dark text, or darken to `#007A54` or darker for filled chips | Figma, fix   |
| `color.status.danger`                                  | Errors, rejected, cancelled                             | `#FB7181` (Figma `Primary/Red`). White text on it: 2.70:1, **fails**. Same rule as success; filled chips need a darker red (proposed `#C0392B`, check with the designer) | Figma, fix   |
| `color.status.warning` / `info` / `pending`            | Status                                                  | Not in Figma. Designer to add. Never colour alone (NFR-45) | Missing      |
| (conflict) `Primary/5`                                 | Pink button on the Checkout frame                       | `#FF3C78`. A second "primary" next to `01` purple; white text 3.40:1 **fails**. Designer to remove it or rename it to a non-text accent | Figma, fix   |
| `color.text.inverse`                                   | Text on dark or brand backgrounds                       | `#FFFFFF` (Figma `White - Text`)              | Figma        |
| `font.family.latin`                                    | UI text                                                 | **Poppins** (all Figma text styles). The web scaffold uses Geist today: change to Poppins through `@fontsource/poppins` (needs approval, AGENTS.md §3) | Figma        |
| `font.family.ethiopic`                                 | Amharic text                                            | Poppins has **no Ethiopic glyphs**. Proposed: **Noto Sans Ethiopic** through `@fontsource`, as the second font in the stack (needs approval). Designer to confirm | Figma, check |
| `space.1` to `space.8`                                 | 4, 8, 12, 16, 24, 32, 40, 48 px scale                   | Proposed. Figma has no spacing variables      | Confirm      |
| `radius.sm/md/lg`                                      | Corners                                                 | Not in the Variables that were read. Designer to export. Until then: 6, 8, 12 px | Missing      |
| `size.control.height`                                  | Buttons and text fields                                 | Figma buttons are **46 px** and text fields **44 to 50 px**. Rule: **48 px** minimum on touch screens (NFR-42); 40 px is allowed only for dense desktop tables with a mouse | Rule wins    |
| `touch.min`                                            | Touch target                                            | 48 × 48 px on touch screens (NFR-42); 40 px allowed for dense desktop tables used with a mouse | Rule         |
| `gap.actions`                                          | Space between adjacent actions (e.g. Reject and Accept) | 8 px minimum (NFR-42)                         | Rule         |

**Known contrast risks from the SRS (NFR-41):** white text on the purple gradient, and light purple labels. Check each one with a contrast tool before use. If it fails, darken the background, not the text size.

**Contrast results (WCAG formula, checked 29 Dec 2026):** pass: `#111111`, `#223263`, `#6A717B` on white; white on `#4E17A7`; `#4E17A7` on `#EBF0FF` (9.20:1); `#111111` on `#FFC833`. Fail: `#9098B1` on white (2.87) and on `#EBF0FF` (2.52); white on `#FF3C78` (3.40), `#FB7181` (2.70) and `#00BE82` (2.42); `#FFC833` as text (1.55).

**In code (web):** these tokens are CSS variables in `src/styles/globals.css` and are mapped to the shadcn names: `--primary` = `color.brand.primary`, `--primary-foreground` = `color.brand.primaryText`, `--foreground` = `color.text.primary`, `--muted-foreground` = `color.text.secondary`, `--card` / `--accent` = `color.surface.raised`, `--destructive` = the darker danger red. No hex value is written in a component.

### 6.2.2 Typography and text scale

- Body text: at least 16 px on phone layouts (also stops iPhone Safari from zooming into fields). Labels: 14 px minimum. Never below 12 px.
- **Figma text styles found (Poppins):** `Heading/H6` 12 px bold, line height 1.5; `Body Text/NormalBold` 12 px bold, line height 1.8; `Caption/normal regular line` 10 px regular; `Caption/normalbold` 10 px bold; letter spacing 0.5 on all; `Headline Large` line height 40 px. **The two 10 px caption styles break the 12 px minimum** and must become 12 px in code (and in Figma). A 12 px "H6" is smaller than body text; in code headings follow the scale below.
- **Web text scale (rem, base 16 px):** caption 12 / 0.75, label 14 / 0.875, body 16 / 1, h4 18, h3 20, h2 24, h1 30. Line height 1.5 for body, 1.25 for headings. Letter spacing 0 in code (0.5 px tracking at 10 to 12 px in Figma is a small-text workaround that is not needed at 12 px and above).
- Text must scale to 200 percent of system font size without clipping or overlap (NFR-43). Test with browser zoom at 200 percent and with the largest phone font setting.
- Amharic text is often taller. Allow 30 percent extra length in every label (NFR-54).
- Numbers: tabular figures in price and stock fields so columns line up.

### 6.2.3 Money, dates, phone and plate formats

| Data           | Display rule                                                                   | Example              |
| -------------- | ------------------------------------------------------------------------------ | -------------------- |
| Money          | ETB, thousands separator, 2 decimals, from santim (÷ 100)                      | `2,352.96 ETB`       |
| Negative money | Minus sign plus text in statements                                             | `−120.00 ETB`        |
| Percent        | Whole numbers for discounts (0 to 90)                                          | `20% off`            |
| More rules     | Full number and amount rules are in 6.2.3a below                               |                      |
| Stock          | "12 left" or "Out of stock" (never just a number alone)                        | `12 left`            |
| Date           | Gregorian, time zone Africa/Addis_Ababa (FR-051)                               | `29 Dec 2026, 14:30` |
| Relative time  | "5 min ago", not "5 mins ago" in Amharic copy                                  | Use translation keys |
| Phone          | E.164 stored. Shown as `+251 91 234 5678`. Masked in lists: `+251 9•• ••• 678` |                      |
| Plate          | `ET 123-ABCD` pattern (FR-042)                                                 |                      |
| Order number   | Monospace, copy button                                                         | `MG-261228-0001`     |

### 6.2.3a Numbers and amounts (full rules)

All money is an integer in **santim** from the API (fields end in `Santim`). 1 ETB = 100 santim. Code never does float math on money; it formats the integer (W-01) and parses input back to an integer (W-02).

| Case                          | Rule                                                                                                          | Example                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| Normal amount                 | Comma thousands separator, dot decimal, always 2 decimals, `ETB` after the number with a non-breaking space    | `235296` → `2,352.96 ETB`       |
| Zero                          | Show the zero, not a dash or "Free", unless the field has its own label (delivery for pickup: "Free pickup")  | `0.00 ETB`                      |
| Large amount                  | No rounding, no "K" or "M" in tables, statements or receipts                                                   | `12,680,000.00 ETB`             |
| Compact (dashboards only)     | Allowed only on overview cards, with the full value in the tooltip and screen-reader text                      | `12.68M ETB`                    |
| Negative                      | True minus sign `−` (U+2212) before the number, plus a word in statements ("Refund", "Adjustment")            | `−120.00 ETB`                   |
| Discount line                 | Minus sign, same 2 decimals                                                                                    | `Items discount −588.24 ETB`    |
| Original and discounted price | Original struck through **and** labelled for screen readers ("Was 2,941.20 ETB, now 2,352.96 ETB")             | ~~`2,941.20 ETB`~~ `2,352.96 ETB` |
| Price range                   | Both ends formatted the same way, en dash, one `ETB` at the end                                                | `2,451.00–3,000.00 ETB`         |
| Currency word                 | `ETB` only. Never "Birr", "br" or a `$` sign (FR-052)                                                          |                                 |
| Amharic UI                    | Same Western digits and the same format; the word `ብር` may replace `ETB` only through the string table      | `2,352.96 ብር`                   |
| Input                         | `MoneyInput` accepts digits, one dot, up to 2 decimals; commas are ignored when typing; sends santim           | `2,352.9` → `235290`            |
| Rounding                      | Done on the server only (doc 8 F-13 to F-16). The screen never computes a total it sends                       |                                 |
| Percent (change)              | Sign, up to 1 decimal, no space before `%`                                                                      | `+4.6%`, `−3.6%`                |
| Percent (rates)               | Commission and fees as set in config, up to 2 decimals                                                         | `7%`, `2.5%`                    |
| Quantity and stock            | Whole numbers with a word                                                                                      | `12 left`, `Qty 3`              |
| Counts                        | Comma separator from 1,000                                                                                     | `1,204 orders`                  |
| Rating                        | 1 decimal, out of 5, with the count                                                                            | `4.6 (128)`                     |
| Distance and time             | `km` with 1 decimal; minutes as whole numbers                                                                  | `3.4 km`, `25 min`              |
| Countdown                     | `mm:ss`, never above the configured window                                                                     | `09:59`                         |
| Order number                  | From the API, monospace, copy button. Never a made-up `#12345678`                                              | `MG-261228-0001`                |
| Phone                         | E.164 stored; display `+251 91 234 5678`; masked in lists `+251 9•• ••• 678`                                    |                                 |
| Plate                         | `ET 123-ABCD` pattern; the vehicle type is a separate label, not part of the plate                             | `SUV · ET 123-ABCD`             |
| Tyre size and part codes      | Shown exactly as entered, no number formatting                                                                 | `195/65 R15`, `SP13126`         |
| Dates in tables               | `29 Dec 2026, 14:30` (Addis time); sortable by the ISO value underneath                                         |                                 |
| Tabular figures               | Prices, stock and money columns use tabular numbers (`font-variant-numeric: tabular-nums`) and align right      |                                 |

### 6.2.4 Motion and feedback

- Respect "reduce motion" (NFR-48). Skeleton loaders replace spinners for lists (NFR-03).
- No flashing content above 3 times per second (NFR-48).
- Every button shows a loading state after tap and is disabled until the server responds (FR-136).

### 6.2.5 Icons and labels

- Every icon-only control has a text label for screen readers (NFR-44): bell, search, filter, heart, share, bottom nav.
- Navigation icons (bottom bar on phones, sidebar on desktop) also get a visible text label (NFR-44).
- Status uses text plus icon, never colour alone (NFR-45). Example: order status chip shows an icon and the word "Accepted".

### 6.2.6 Responsive layout: phone and desktop (FR-296, NFR-57)

Every screen must work from **360 px** wide phones up to **1440 px** and wider desktops. The Figma file has phone frames only for buyer, merchant and rider screens, and the admin designs are desktop only. This section is the rule for the missing size.

**Breakpoints (Tailwind defaults, mobile first):**

| Name | Width          | Typical device            | Layout                                                                                                  |
| ---- | -------------- | ------------------------- | ------------------------------------------------------------------------------------------------------- |
| base | 360–639 px     | Phone                     | One column. Bottom navigation (max 5 items, icon + label). Sticky bottom action bar                     |
| `sm` | 640–767 px     | Large phone, small tablet | One column, wider cards; product grid 2 → 3 columns                                                     |
| `md` | 768–1023 px    | Tablet                    | Navigation becomes a collapsible side rail; two-column forms; product grid 3 columns                    |
| `lg` | 1024–1279 px   | Laptop                    | Full sidebar (as in the admin design), tables show all columns, list and detail side by side            |
| `xl` | 1280 px and up | Desktop                   | Same as `lg`; content max 1440 px, centred; text lines max 75 characters                                |

**Per role:**

| Area     | Phone (base, `sm`)                                                                                                              | Desktop (`lg`, `xl`)                                                                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Buyer    | Figma phone frames. Bottom nav: Home, Search, Orders, Favourites, Account                                                       | Top bar with search box, links, cart and account. Product grid 4 columns. Filters in a left column, not a sheet. Checkout: form on the left, sticky summary on the right |
| Merchant | Figma phone frames. Bottom nav: Dashboard, Orders, Parts, Payouts, More                                                         | Sidebar like the admin design. Orders and parts as tables with filters. The new order card opens as a side panel; its countdown stays visible                         |
| Rider    | Phone in practice. Large buttons (56 px), one task per screen                                                                   | Works, centred at 480 px wide (no separate desktop layout)                                                                                                           |
| Staff    | Sidebar becomes a menu button; tables become cards (one card per row, key fields, "View" for the rest); filters in a sheet      | Admin design: sidebar (Dashboard, Merchants, Orders, Riders, Buyers, Disputes, Catalog, Finance, Reports, Staff), header with search, language switch and user menu  |

**Rules for every screen:**

- No horizontal scroll of the page at any width. Wide tables scroll **inside** their card, with the first column sticky.
- Touch targets 48 × 48 px on phone layouts (NFR-42), 8 px between adjacent actions. Desktop tables may use 40 px rows.
- Sheets and dialogs: bottom sheet on phones; centred dialog (max 560 px) or side panel on desktop. One component, two layouts (`ResponsiveDialog`, 6.7).
- Sticky bottom bars respect the phone safe area (`env(safe-area-inset-bottom)`) and never hide the focused field (NFR-71).
- Hover is never the only way to see something: no hover-only menus, and no key data only in tooltips. Everything works by tap and by keyboard.
- Images use `srcset` with the API's thumbnail and full sizes (FR-240), so phones do not download desktop images.
- Test widths in review and CI: 360, 768, 1024 and 1440 px (doc 9 T-WEB-01, 6.19).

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

All routes are routes of the one web app (6.15). Buyer and public routes have no prefix; merchant routes start with `/shop`, rider routes with `/rider`, and staff routes with `/admin`, `/ops`, `/finance`, `/agent` or `/field`. Shared routes (`/sign-in`, `/settings`, `/notifications`, `/legal`, `/help`) serve every role. Each screen works on phone and desktop (6.2.6).

### 6.4.1 Buyer and public screens

| Screen key       | Route                 | Access                | UC           | Notes                                                                                                        | Phase |
| ---------------- | --------------------- | --------------------- | ------------ | ------------------------------------------------------------------------------------------------------------ | ----- |
| splash | first visit dialog | Public | UC-01 | Language choice (English, Amharic) on first visit (FR-050), saved in a cookie | P1 |
| signin | `/sign-in` | Public | UC-01 | Phone + password, OTP option, Google, Facebook | P1 |
| otp | `/sign-in/otp` | Public | UC-01 | 6 boxes, `autocomplete="one-time-code"` (browser SMS fill), 60 s resend timer | P1 |
| register | `/sign-up` | Public | UC-01 | Name, phone, role (Customer or Supplier), password, consents | P1 |
| consent-blocking | `/terms-update` | Signed in | UC-01 | Blocking re-accept screen (FR-252) | P1 |
| forgot | `/password/forgot` | Public | UC-02 | Sends OTP | P1 |
| reset | `/password/reset` | Public (token) | UC-02 | New password | P1 |
| home | `/` | Public | UC-05 | Category tiles, special offers, top-rated parts | P1 |
| search | `/search?q=` | Public | UC-05 | Results, filters, sort, vehicle chip | P1 |
| filters | sheet on search | Public | UC-05 | FR-107 | P1 |
| vehicle-picker | sheet | Customer | UC-05 | Saved vehicles, "one-off vehicle" | P1 |
| part | `/parts/:id` | Public | UC-05 | The catalog part with all shops that sell it (`GET /parts/:id`) | P1 |
| product | `/listings/:id` | Public | UC-05 | One shop's offer. Tabs: Detail, Features, Warranty (return policy in P1), Reviews. Data: `GET /listings/:id` | P1 |
| compare | `/parts/:id/compare` | Public | UC-05 | Same part across shops | P1 |
| shop | `/shops/:id` | Public | UC-05 | Phone and exact address only after acceptance (FR-058) | P1 |
| cart | `/cart` | Customer | UC-06 | One shop only (FR-125) | P1 |
| checkout | `/checkout` | Customer | UC-06 | Address, delivery or pickup, payment, summary | P1 |
| address-edit | `/addresses/new` | Customer | UC-06 | Map pin, landmark | P1 |
| payment-status | `/payments/:id` | Customer | UC-06 | Paid, Failed, Pending (FR-135) | P1 |
| order-success | `/orders/:id/created` | Customer | UC-06 | "Order successfully created" (FR-137) | P1 |
| orders | `/orders` | Customer | UC-06 | Filters by status and date | P1 |
| order-detail | `/orders/:id` | Customer | UC-06, UC-08 | Timeline, rider contact, delivery code (buyer only) | P1 |
| receipt | `/orders/:id/receipt` | Customer | UC-09 | PDF download or print, share link | P1 |
| return-new | `/orders/:id/return` | Customer | UC-10 | Reason, 1 to 5 photos | P1 |
| review | `/orders/:id/review` | Customer | UC-11 | Merchant and rider ratings | P1 |
| favourites | `/favourites` | Customer | UC-05 | Parts and shops | P1 |
| addresses | `/settings/addresses` | Customer | UC-06 | Address book | P1 |
| vehicles | `/settings/vehicles` | Customer | UC-05 | Saved vehicles | P1 |
| notifications | `/notifications` | Signed in | UC-12 | Unread badge | P1 |
| settings | `/settings` | Signed in | UC-02 | Account, security, language, theme, notifications (web push on or off, FR-294), install app | P1 |
| security | `/settings/security` | Signed in | UC-02 | Change password, phone, sessions, login history, MFA (optional) | P1 |
| sessions | `/settings/sessions` | Signed in | UC-02 | Browser list (browser and approximate area), revoke (FR-029) | P1 |
| privacy | `/settings/privacy` | Signed in | UC-16 | Export, delete account (FR-044 to FR-048) | P1 |
| legal | `/legal/:doc` | Public | UC-01 | Terms, Privacy, Returns, Prohibited items (FR-258) | P1 |
| help | `/help` | Public | — | FAQ, call center, chat-less (NFR-53) | P1 |
| offline | overlay | All | — | Banner and cached views | P1 |
| maintenance | full screen | All | — | FR-230 | P1 |
| new-version | banner | All | — | "A new version is ready. Reload" (NFR-66); unsaved form data kept | P1 |
| not-found | `*` | Public | — | Useful page with search and home link | P1 |
| delivery-code | `/orders/:id/code` | Customer (buyer) | UC-08 | Shows the 4-digit delivery code (FR-167), "Send again by SMS" (FR-288) | P1 |
| pickup-code | `/orders/:id/pickup` | Customer (buyer) | UC-06 | Pickup code and shop address after `ready_for_pickup` (FR-287) | P1 |
| blocked-users | `/settings/blocked` | Signed in | UC-11 | List and unblock (FR-057) | P1 |
| email | `/settings/email` | Signed in | UC-02 | Add, verify, remove email (FR-031) | P1 |
| consents | `/settings/consents` | Signed in | UC-16 | Marketing, location, analytics switches; withdraw any time (FR-254) | P1 |
| my-reports | `/settings/reports` | Signed in | UC-11 | Status of my reports (FR-197) | P1 |
| returns | `/returns` | Customer | UC-10 | My returns and their status (FR-183) | P1 |
| recently-viewed | `/recent` | Customer | UC-05 | FR-114 | P1 |
| social-complete | `/sign-up/social` | Public (social token) | UC-01 | Phone + OTP after Google or Facebook sign-up (FR-017) | P1 |
| account-frozen | full screen | Signed in | UC-02 | Recycled-number review message and support (FR-289) | P1 |

### 6.4.2 Merchant screens (`/shop`)

| Screen key      | Route               | Access   | UC           | Notes                                                                                                                                                                                                              | Phase |
| --------------- | ------------------- | -------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- |
| merchant-signup | role = Supplier | Public | UC-03 | Same as customer register, role preselected | P1 |
| onboard-1 | `/shop/onboard/business` | Merchant | UC-03 | Step 1 of 3. Business name, TIN, owner name, phone (prefilled), optional email, licence upload | P1 |
| onboard-2 | `/shop/onboard/shop` | Merchant | UC-03 | Step 2 of 3. Map pin first (fills address), sub-city, woreda, pickup and delivery toggle; working hours pre-filled Mon–Sat 08:30–18:00 with "Change" link (unique days, "24 hours", urgent toggle); one shop photo | P1 |
| onboard-3 | `/shop/onboard/review` | Merchant | UC-03 | Step 3 of 3. Summary with "Edit" links, Merchant Agreement (scroll to end, tick), Complete | P1 |
| pending | `/shop/onboard/pending` | Merchant | UC-03 | "We will review within X hours", resubmit if rejected. Shows "Add your first part" so the merchant can list parts while waiting | P1 |
| dashboard | `/shop` | Merchant | UC-04 | Quick stats (Today, Week, Month), availability toggle, added parts | P1 |
| new-orders | `/shop/orders/new` | Merchant | UC-07 | Countdown per order; sound in the open tab, web push when closed, SMS fallback (FR-159) | P1 |
| order-detail | `/shop/orders/:id` | Merchant | UC-07, UC-08 | Accept, reject with reason, handed over, rider code | P1 |
| orders | `/shop/orders` | Merchant | UC-07 | History with filters and search by order number | P1 |
| listings | `/shop/parts` | Merchant | UC-04 | List, search, filters, bulk actions | P1 |
| part-new | `/shop/parts/new` | Merchant | UC-04 | Photo-first entry (FR-085) | P1 |
| part-edit | `/shop/parts/:id/edit` | Merchant | UC-04 | Version field, history | P1 |
| bulk-import | `/shop/parts/import` | Merchant | UC-04 | Upload, row report, fix-and-retry file | P1 |
| stock-alerts | `/shop/parts/stock` | Merchant | UC-04 | Low stock, stale stock (FR-093, FR-095) | P1 |
| returns | `/shop/returns` | Merchant | UC-10 | Respond within 12 h | P1 |
| reviews | `/shop/reviews` | Merchant | UC-11 | Reply once | P1 |
| statements | `/shop/statements` | Merchant | UC-15 | Period, CSV and PDF (FR-103) | P1 |
| payouts | `/shop/payouts` | Merchant | UC-09 | Payout account, hold notice | P1 |
| staff | `/shop/staff` | Owner | UC-03 | Staff list, add, remove | P1 |
| shop-settings | `/shop/settings` | Merchant | UC-03 | Edit details, re-verify notice (FR-078) | P1 |
| notifications | `/notifications` | Merchant | UC-12 | Same centre as customer | P1 |
| settings | `/settings` | Merchant | UC-02 | Same as customer, plus MFA (FR-034) | P1 |

### 6.4.3 Rider screens (`/rider`, installed web app)

| Screen key         | Route             | Access | UC    | Notes                                                   | Phase |
| ------------------ | ----------------- | ------ | ----- | ------------------------------------------------------- | ----- |
| rider-signin | `/sign-in` | Rider | UC-08 | Phone + password, OTP (staff rules apply if MFA on) | P1 |
| rider-home | `/rider` | Rider | UC-08 | Online or offline switch, earnings today, cash held, "Install app" prompt (FR-292) | P1 |
| offer | sheet over home | Rider | UC-08 | 2-minute countdown, accept or decline | P1 |
| job | `/rider/jobs/current` | Rider | UC-08 | Map, pickup, drop, steps, navigation buttons | P1 |
| job-handover | step on job | Rider | UC-08 | Merchant hand-over or rider code (FR-153, FR-166) | P1 |
| job-code | step on job | Rider | UC-08 | 4-digit delivery code, lock after 5 wrong | P1 |
| job-cash | step on job | Rider | UC-09 | COD collected amount, reason if different | P1 |
| job-unreachable | sheet | Rider | UC-08 | After 10 minutes and 3 logged calls | P1 |
| job-issue | sheet | Rider | UC-08 | Issue type, optional photo | P1 |
| earnings | `/rider/earnings` | Rider | UC-09 | Today, week, completed jobs | P1 |
| cash | `/rider/cash` | Rider | UC-09 | Cash held, limit, deposit history | P1 |
| queue | banner | Rider | UC-08 | "3 updates waiting to sync" (FR-182, FR-293). Queue kept in the browser (W-21) | P1 |
| location-indicator | persistent banner | Rider | UC-08 | "Your location is shared while you are online" (FR-173). Location only while the app is open (browser limit) | P1 |
| notifications | `/notifications` | Rider | UC-12 |  | P1 |
| settings | `/settings` | Rider | UC-02 | Same as customer | P1 |

### 6.4.4 Staff screens: admin, dispatcher, finance, call center, field agent

| Screen key         | Route                     | Role                               | UC           | Notes                                                                              | Phase |
| ------------------ | ------------------------- | ---------------------------------- | ------------ | ---------------------------------------------------------------------------------- | ----- |
| admin-login | `/sign-in` (staff: TOTP step `/sign-in/mfa`) | All staff | UC-13 | Password, then TOTP step (FR-033) | P1 |
| mfa-setup | `/settings/mfa/setup` | All staff | UC-13 | Shows recovery codes once | P1 |
| overview | `/admin` | Admin | UC-13 | Operations dashboard (admin design p.1): KPI cards, dispatch queue, needs review, pilot goals (FR-209) | P1 |
| merchants | `/admin/merchants` | Admin | UC-03 | Merchants (admin design p.2): tabs All, Pending, Active, Suspended; approve, reject, request info | P1 |
| merchant-detail | `/admin/merchants/:id` | Admin | UC-03 | Merchant approval (admin design p.3): licence (signed link), owner, payout method, TIN duplicate flag, review note | P1 |
| riders | `/admin/riders` | Admin | UC-13 | Riders (admin design p.6): status, cash held, rating; Add rider, approve, suspend, Settle cash | P1 |
| orders | `/admin/orders` | Admin, Ops | UC-13 | Orders (admin design p.4): status tabs, search, Export CSV, cancel, refund (reason) | P1 |
| dispatch | `/ops/dispatch` | Dispatcher (`admin_ops`) | UC-08 | Unassigned orders, riders on map, assign and reassign | P1 |
| disputes | `/admin/disputes` | Admin | UC-10 | Disputes and returns (admin design p.8): SLA timers, overdue first, evidence photos, decision note (FR-213) | P1 |
| moderation | `/admin/moderation` | Admin | UC-13 | Parts, photos, reports (FR-232). Reviews have their own page | P1 |
| users | `/admin/users` | Admin | UC-13 | Search, status, unlock, reason | P1 |
| user-detail | `/admin/users/:id` | Admin | UC-13 | Audit of this user, sessions | P1 |
| config | `/admin/config` | Admin, Super admin | UC-13 | Versioned settings with effective date (FR-214, FR-215) | P1 |
| zones | `/admin/zones` | Admin | UC-13 | Delivery fee zones (admin design p.9): area list and flat fee per zone (FR-233, see 6.9.3 A5) | P1 |
| feature-flags | `/admin/flags` | Super admin | UC-13 | Flags per city and role (FR-231) | P1 |
| announcements | `/admin/announcements` | Admin | UC-13 | Banner, maintenance (FR-230) | P1 |
| catalog | `/admin/catalog` | Admin | UC-13 | Vehicle and parts catalog (admin design p.10): tabs Makes, Models, Parts; Import CSV, Add fitment, corrections (FR-122) | P1 |
| reports | `/admin/reports` | Admin, Finance | UC-13, UC-15 | Reports (admin design p.13): Month 1, 3, 6 tabs, pilot goals, filters and CSV (FR-216) | P1 |
| audit | `/admin/audit` | Admin (read), Super admin (export) | UC-13 | Searchable log (FR-217) | P1 |
| sms | `/admin/sms` | Admin | UC-13 | Failed SMS report, resend (NFR-70) | P1 |
| go-no-go | `/admin/go-no-go` | Admin | UC-13 | 7 metrics vs targets, updated daily (FR-235) | P1 |
| jobs | `/admin/jobs` | Super admin | UC-13 | Dead letters, retry (NFR-10) | P1 |
| finance-recon | `/finance/reconciliation` | Finance | UC-15 | Daily cash per rider (FR-225) | P1 |
| finance-deposits | `/finance/deposits` | Finance | UC-15 | Record deposit (FR-172) | P1 |
| finance-payouts | `/finance/payouts` | Finance | UC-15 | Batch, approve (four-eyes), export, mark paid | P1 |
| finance-refunds | `/finance/refunds` | Finance | UC-15 | Queue, four-eyes, exceptions | P1 |
| finance-commission | `/finance/commission` | Finance | UC-15 | Monthly per merchant | P1 |
| agent-search | `/agent` | Call center | UC-14 | Find by phone, name, order number | P1 |
| agent-order | `/agent/orders/new` | Call center | UC-14 | Assisted order | P1 |
| agent-calls | `/agent/calls` | Call center | UC-14 | Call log and notes | P1 |
| field-shop | `/field/shops/new` | Field agent | UC-17 | Create merchant draft, OTP consent, photos | P1 |
| buyers | `/admin/buyers` | Admin | UC-13 | Buyers (admin design p.7): type Garage or Vehicle owner (D-56), orders, status; filters (FR-295) | P1 |
| reviews | `/admin/reviews` | Admin | UC-11 | Reviews (admin design p.11): reported first, Keep or Hide with reason (FR-197) | P1 |
| staff | `/admin/staff` | Admin, Super admin | UC-13 | Staff and roles (admin design p.14): invite by SMS; roles Admin, Call center, Dispatcher, Finance; revoke (FR-218) | P1 |
| rider-assign | `/ops/orders/:id/assign` | Dispatcher (`admin_ops`) | UC-08 | Rider assignment (admin design p.5): online riders with distance, active jobs, rating; the Dispatcher picks (D-43, FR-174) | P1 |
| finance-home | `/finance` | Finance | UC-15 | Payments and payouts (admin design p.12): Due to merchants, Cash with riders, Telebirr settled; Mark as paid, Receipt | P1 |
| field-home | `/field` | Field agent | UC-17 | My drafts and visits; phone layout first | P1 |

---

## 6.5 Page detail (key pages)

Each page below lists: purpose, layout (top to bottom), components, data, form rules, states, and accessibility notes. Pages not listed here follow the same pattern and are added before build.

### 6.5.1 Sign-in (every role)

- **Purpose:** Let any user sign in by phone and password, or by phone and OTP, or by Google or Facebook (buyers and merchants). After sign-in, go to the role's home (6.1). Staff then get the TOTP step (`/sign-in/mfa`, FR-033). Layout: phone is one column; desktop is a centred card (max 420 px) with the brand panel on the left from `lg`.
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
- **Components:** `OtpInput` (six boxes, paste support, `autocomplete="one-time-code"` so Chrome on Android and Safari on iPhone can fill the SMS code), `CountdownButton`.
- **Data:** `POST /auth/otp/verify`. On wrong code, the boxes clear and focus returns to box 1. On success, go to the next step.
- **States:** expired (410 `OTP_EXPIRED`, "Code expired. Resend." ), used (410 `OTP_USED`), locked (423 `OTP_LOCKED`, show wait time), send limit (429 with `Retry-After`), SMS not arriving (after 60 s show help options, SC-06).
- **Accessibility:** Countdown announced at start and at 0, not every second (NFR-47). Each box has a label "Digit 1 of 6". Works with screen readers (TalkBack, VoiceOver, NVDA). Paste fills all six.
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
- **Layout (top to bottom):** Search box with "Choose vehicle" chip showing the selected vehicle; category tiles (spare-part categories only, FR-106; no mechanic, garage or car wash tiles, D-52); "Special offers" carousel (only approved offers, FR-102); "Top rated parts"; "Recently viewed"; navigation with text labels: bottom bar on phones (Home, Search, Orders, Favourites, Account), top bar on desktop (6.2.6). Desktop shows offers and top-rated parts as 4-column grids.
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
- **Rules:** Do not show the merchant phone or exact address before acceptance (FR-058).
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
- **Layout:** Order number; countdown in mm:ss counting down from the configured window (SRS section 8 item 12, not 12:31 or larger than the window); buyer first name and area only; items list with quantity; delivery or pickup; distance; two buttons side by side: "Reject" and "Accept" with at least 8 px between them (NFR-42).
- **Rules:** Reject asks for a reason in a sheet before it sends (NFR-51). Accept is blocked if stock is short; show which item and a button "Update stock".
- **Announcements:** Countdown is announced at start, at 50 percent, and at 1 minute left (NFR-47). Not every second.
- **Alerts (D-54):** in an open tab: sound and a title badge until opened or the window ends (the browser needs one click on the page first to allow sound; the dashboard asks for it). Tab closed: web push. Not opened in 60 s or no push permission: SMS (FR-159, FR-203).
- **Desktop:** the card opens as a side panel next to the orders table; the countdown stays visible while scrolling.

### 6.5.11 Rider job (step screen)

- **Purpose:** Guide the rider through the four steps with no mistakes.
- **Layout:** Map with pickup and drop pins and a route button for navigation apps (FR-164); the current step as a large button (for example "Arrived at shop"); progress steps listed with text; at the bottom, the buyer contact (masked phone with call button) and a report issue link.
- **Steps:** Arrived at shop → Picked up (needs hand-over) → Arrived at buyer → Delivered (needs 4-digit code). COD adds a cash step.
- **Code entry:** Six-box style is not used. Use a 4-box code entry with large keypad (rider may be outdoors). Wrong code shows attempts left. At 5, lock message and "Call operations" button (FR-167).
- **Offline (D-53):** each step is saved in the browser queue (W-21) and shows a small "Waiting to sync" tag. Steps still show in the right order and are sent through `POST /rider/sync` when the connection is back (FR-182, FR-293). The current job is kept by the service worker so the screen opens without a connection.
- **Touch:** Buttons 56 px tall for gloves and bright sun (above the 48 px minimum, NFR-42). Screen stays on during a job (Screen Wake Lock API where the browser has it).

### 6.5.12 Admin: merchant approvals

- **Purpose:** Approve or reject merchants with a reason.
- **Layout:** Table with status tabs (Pending, Info requested, Rejected, Verified); columns: business name, TIN (masked after first 3 digits), submitted, waiting time, flags (duplicate TIN). Row opens detail with documents shown through signed links that expire in 15 minutes (FR-247).
- **Actions:** Approve (confirm dialog shows what changes, Verified badge, trial dates), Reject (reason required, visible to merchant), Request info (text required).
- **Rules:** Keyboard operable, table headers set (NFR-49). Document viewer has zoom and a text alternative.

### 6.5.13 Admin: dispatch board

- **Purpose:** Keep orders moving.
- **Layout:** Left: unassigned orders sorted by age, with a red mark for those over the escalation time (FR-175). Right: map of riders with status and last location, plus a list version for accessibility (the same data, not map only, NFR-49). Assign button opens a picker with reason for reassign (FR-174).
- **Design (admin design p.1 and p.5):** dispatch queue card on the dashboard; the assign page lists online riders with distance, active jobs and rating (`GET /ops/orders/:id/rider-candidates`). Distance order is only for display; the Dispatcher picks (D-43).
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
| New version (web app updated)                    | "A new version is ready."                                                         | Reload button; unsaved form data kept         |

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
| ZoneEditor        | `components/admin/`         | Area list and flat fee per zone (admin design); fee preview | Zones                             |
| AuditTable        | `components/admin/`         | Filter, paginate, export                   | Audit log                         |
| CursorList        | `components/common/`        | Cursor pagination                          | All long lists                    |
| NotificationItem  | `components/notifications/` | Read state, link to the screen             | Notification centre               |
| MaskedPhone       | `components/common/`        | Masked display, call button (`tel:` link)  | Order, rider, agent               |
| AppShell          | `components/layouts/`       | Role navigation: bottom bar on phones, sidebar on desktop (6.2.6) | Every signed-in page |
| RoleSwitcher      | `components/layouts/`       | Switch role for users with more than one   | Account menu                      |
| DataTable         | `components/common/`        | Table on desktop, cards on phones; sticky first column; sort, filters | Every staff and merchant list |
| ResponsiveDialog  | `components/common/`        | Bottom sheet on phones, dialog or side panel on desktop | Every sheet and dialog |
| KpiCard           | `components/common/`        | Value, change with arrow and text, full value for screen readers | Dashboards |
| LanguageSwitch    | `components/common/`        | EN / አማ switch, saves choice                | Header, sign-in                   |
| InstallPrompt     | `components/pwa/`           | "Install the app" card (FR-292)            | Rider home, settings              |
| PushPermissionCard| `components/pwa/`           | Explains, then asks browser push permission (FR-294) | Merchant and rider home, settings |
| SyncQueueBanner   | `components/rider/`         | "3 updates waiting to sync" (FR-293)       | Rider screens                     |

---

## 6.8 New hooks (summary; the full list per screen is in 6.18)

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
| useAppConfig      | `GET /app-config`                                         | Query at start: flags, maintenance, announcements, web push public key             |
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
| 16  | Mechanic, Garage, Car Wash tiles visible                                                                                                                                | Remove from the design (D-52)                                                                                                         |
| 17  | Missing screens: rider app, admin panel, dispatch, returns, tracking, notifications, settings, favourites, compare, addresses, empty and error states, payout statement | Added in 6.4. Empty and error states in 6.3                                                                                    |
| 18  | Google and Facebook on merchant sign-up                                                                                                                                 | Allowed, but phone still verified before use (FR-017)                                                                          |

---

### 6.9.1 Additional findings from the eight design exports (29 Dec 2026)

| #   | Where in design                    | Problem                                                                                                                                | Fix                                                                                                                      |
| --- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| D1  | Product, cart, mechanic cards      | "Birr" and "ETB" both used for money                                                                                                   | ETB everywhere (FR-052)                                                                                                  |
| D2  | Cart (3 lines)                     | Each line shows 3,450 Birr (3 lines = 10,350), but Items Total shows 47.15 ETB                                                         | Totals from the server only. Rebuild the design data.                                                                    |
| D3  | Cart summaries                     | Delivery shows 250 per line, then 25.83 in the summary. Total is 41.39 on one screen and 51.39 (with a 10 ETB mechanic fee) on another | One formula (FR-128). No mechanic fee (D-52).                                                                           |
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
| D17 | Mechanic and garage screens        | "Book Service", Pick-up/Self-service and Mobile/On spot                                                                                | Out of scope (Phase 1 only, D-52)                                                                                               |
| D18 | Order cards                        | Countdown "12:31", larger than the 10-minute window                                                                                    | Already in 6.5.10 (mm:ss from config)                                                                                    |
| D19 | Review and product sample text     | Seat-cover reviews on a tyre product                                                                                                   | Use matching sample data before any demo                                                                                 |

### 6.9.2 Findings from the live Figma file (29 Dec 2026)

| #   | Where in design                         | Problem                                                                                                           | Fix                                                                                                            |
| --- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| F1  | Whole file                              | Phone screens only. No desktop layouts for buyer and merchant screens (admin pages: see 6.9.3)                                  | Designer to add desktop frames for buyer and merchant screens, or the team builds them from the rules in 6.2.6 with shadcn/ui and these tokens |
| F2  | Frame sizes                             | Three phone widths (375, 390, 414 px) in one flow                                                                 | One phone width (360 px, 6.2.6) and one desktop width (1440 px) per screen                                |
| F3  | Variables                               | Colour variables named `01` to `04` next to `Primary/Yellow`, `Primary/5`, `Green/5`                              | One naming scheme matching 6.2.1 (`color.brand.primary` …)                                                      |
| F4  | Checkout                                | A second primary colour `Primary/5` `#FF3C78` beside purple `#4E17A7`                                              | One brand primary (6.2.1)                                                                                       |
| F5  | Grey text                               | `Neutral/Grey` `#9098B1` used for text: 2.87:1                                                                     | Use `#6A717B` for real text (4.93:1)                                                                            |
| F6  | Status colours                          | White text on green `#00BE82` (2.42:1) and red `#FB7181` (2.70:1)                                                  | Darker filled chips or dark text (6.2.1)                                                                        |
| F7  | Text styles                             | Captions at 10 px; "H6" at 12 px                                                                                  | 12 px minimum (6.2.2)                                                                                           |
| F8  | Fonts                                   | Poppins only; no Ethiopic font                                                                                     | Add an Ethiopic font (6.2.1)                                                                                    |
| F9  | Buttons, tabs                           | Buttons 46 px high, tab items 39 to 42 px, small "btn" chips 24 px                                                 | 48 px touch targets (NFR-42)                                                                                    |
| F10 | Money texts                             | `2,941.2` (one decimal), `2,451 ETB` (none), `2,451-3000 ETB` (mixed separators), `0 ETB`, `126,800 ETB`            | Rules in 6.2.3a                                                                                                 |
| F11 | Phone texts                             | Five styles: `+ 251 911 09 80 34`, `+251 929906900`, `0918819955`, `+251 929906900a` (typo), `+251 918819955`      | One display format; masked in lists (6.2.3a)                                                                   |
| F12 | Order number                            | `#29574583`                                                                                                       | `MG-YYMMDD-NNNN` from the API (doc 4 Order)                                                                     |
| F13 | Plates                                  | Vehicle type inside the plate text (`SUV ET 123-ABCD`)                                                            | Type and plate as two fields (6.2.3a)                                                                           |
| F14 | Dashboard numbers                       | `+1.74 %`, `−3.56 %` with a space before `%`; `2,500-35,000 ETB` ranges                                           | `+1.7%`; ranges with an en dash and 2 decimals (6.2.3a)                                                         |

### 6.9.3 Findings from the admin page designs (Admin_Pages.pdf, 14 desktop pages, 29 Dec 2026)

The admin designs cover: Operations dashboard, Merchants, Merchant approval, Orders, Rider assignment, Riders, Buyers, Disputes and returns, Delivery fee zones, Vehicle and parts catalog, Reviews, Payments and payouts, Reports, Staff and roles. They match the screens in 6.4.4. Points to fix or decide:

| #   | Where                        | Problem                                                                                              | Fix                                                                                                                          |
| --- | ---------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| A1  | Every money value            | `ETB 900`: currency before the number, no decimals                                                    | `900.00 ETB` (6.2.3a). Compact values (`12.68M ETB`) only on dashboard cards                                                  |
| A2  | Orders, search box           | Order numbers like `#1043`; search hint "order #1043, shop, or phone"                                 | Use the API order number `MG-261228-0001`; hint "Order number, shop or phone"                                                |
| A3  | Payments and payouts         | Settlement shown as "Twice weekly"                                                                    | The SRS says weekly payouts (FR-226). **Owner to decide** (6.20, Q-1). Until then the screen shows the schedule from config |
| A4  | Rider assignment             | Riders listed by distance                                                                             | Fine as a display order. The Dispatcher picks; nothing is assigned automatically (D-43)                                       |
| A5  | Delivery fee zones           | Zones are lists of areas (Zone A, B, C) with a flat fee (150, 250, 350), not map polygons             | FR-233 says polygons. **Owner to decide** (6.20, Q-2). Proposal: area lists with a flat fee in P1                            |
| A6  | Staff and roles              | Roles offered: Admin, Call center, Dispatcher                                                         | Add Finance, Field agent and Super admin (FR-218). Admin and Dispatcher are both `admin_ops` today (D-55, 6.20 Q-5)                                           |
| A7  | Tables with phone numbers    | Check each table: full phone numbers in lists                                                         | Masked in lists (`+251 9•• ••• 678`); full number only where the role needs it (call center, detail page)                    |
| A8  | Merchant approval            | Payout account shown in full                                                                          | Show the method and the last 4 digits only                                                                                   |
| A9  | Merchants tabs               | All, Pending, Active, Suspended                                                                       | Map to shop states: Pending = submitted or info requested; Active = verified; add Rejected (UC-03)                            |
| A10 | Reviews                      | Keep or Hide a reported review                                                                        | Hide needs a reason and is audit-logged (FR-197)                                                                             |
| A11 | Status pills                 | Colour pills                                                                                          | Every pill has text and an icon, and passes contrast (NFR-45, 6.2.1)                                                         |
| A12 | Whole set                    | Desktop only                                                                                          | Phone layout follows 6.2.6 (sidebar becomes a menu, tables become cards)                                                     |
| A13 | Header                       | EN / አማ switch                                                                                        | Matches FR-050. Same `LanguageSwitch` for every role                                                                          |
| A14 | Reports                      | Pilot goals such as "Orders 312 / 300"                                                                | Values come from `GET /admin/analytics/pilot_goals` and the go/no-go targets (FR-235); counts use comma separators          |

## 6.10 Accessibility and localisation checklist (per screen, before merge)

- [ ] Contrast 4.5:1 for text and 3:1 for large text, checked with a tool (NFR-41).
- [ ] Touch targets 48 px on phone layouts, 8 px between adjacent actions (NFR-42).
- [ ] Checked at 360, 768, 1024 and 1440 px: no page scroll sideways, nothing cut off (6.2.6, FR-296).
- [ ] Text scales to 200 percent without clipping, including Amharic (NFR-43).
- [ ] Icon-only controls have labels (NFR-44).
- [ ] Status uses text and icon, not colour alone (NFR-45).
- [ ] Form errors are announced and focus goes to the first error (NFR-46).
- [ ] Countdowns announce at checkpoints only (NFR-47).
- [ ] Reduce motion respected; no flashing (NFR-48).
- [ ] Web: keyboard operable, visible focus, tables have headers (NFR-49).
- [ ] Every string comes from the translation table, 30 percent longer text fits (NFR-54).
- [ ] Money, date, phone formats match 6.2.3 (NFR-55).
- [ ] WCAG 2.2 (NFR-71): focus not hidden by sticky bars; drag actions have a tap option; targets at least 24 px (we use 48 px on phones); no re-entering data already given in the same flow; sign-in allows paste and password managers (no paste blocking in password or OTP fields).

---

## 6.11 Performance and offline rules (frontend)

| Rule                                 | Target                                                                         | Source         |
| ------------------------------------ | ------------------------------------------------------------------------------ | -------------- |
| First content on a 2 GB Android phone, 3G | Under 2.5 s first visit with skeletons; under 1.5 s on repeat visit (service worker cache) | NFR-03 |
| JavaScript per role (first screen)   | Under 200 KB gzipped; each role area and each page lazy-loaded                 | NFR-04         |
| Typical order session data           | Under 3 MB                                                                     | NFR-04         |
| Search response                      | Under 2 s p95 on 4G                                                            | NFR-01, FR-105 |
| Photos                               | List images 30 KB or less, `srcset`; resized in the browser to 1600 px longest side before upload | FR-240, FR-241 |
| Cached data                          | Service worker caches the app shell and static files; TanStack Query keeps last-viewed lists in memory; the rider's current job is cached for offline use. No other personal data in caches | NFR-59, FR-292 |
| Offline writes                       | Only rider job actions are queued (W-21). Other writes are disabled offline with a message | FR-293, NFR-59 |
| Requests                             | Timeout 15 s with retry button; writes use idempotency keys                    | NFR-58         |
| Error-free sessions                  | 98 percent or more (browser error reporting)                                   | NFR-61         |
| Core Web Vitals                      | LCP under 2.5 s, INP under 200 ms, CLS under 0.1 on phone and desktop           | Checklist 4.6  |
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
| D-13 | One mobile app with roles, or three apps | **Superseded by D-51:** one web app with role-based screens (6.1).                                            |
| D-14 | Mobile framework                         | **Superseded by D-51:** no mobile apps.                                                                       |
| D-15 | Web framework                            | React 19 with Vite, Tailwind and shadcn/ui, same as the team's worksim stack. Accepted.                       |
| D-16 | Figma tokens                             | Export from Figma Variables before any component is built. Owner: designer.                                   |
| D-17 | Amharic copy                             | **Decided:** the owner writes and checks all Amharic text (app strings, SMS, push, legal pages) before pilot. |
| D-41 | Public web SEO                           | P1: share pages only (6.14). No indexed catalog (D-52).                                                       |
| D-48 | Accessibility level                      | WCAG 2.2 AA.                                                                                                  |
| D-39 | Merchant wizard                          | **Decided:** 3 steps, "as simple as possible". Design must be updated from 6 steps.                           |
| D-51 | Platform | **Decided:** one responsive web app, role-based screens, phone and desktop. No mobile apps. |
| D-52 | Scope | **Decided:** Phase 1 only. |
| D-53 | Rider offline | **Decided:** installable web app with an offline queue (W-21). |
| D-54 | Alerts | **Decided:** web push, in-app and SMS fallback. |
| D-55 | Dispatcher | **Decided:** display name of `admin_ops`. |
| D-56 | Buyers page | **Decided:** admin Buyers page; buyer type garage or vehicle owner. |

---

## 6.14 SEO and metadata (FR-284, FR-285, D-41)

Most Meda Garage screens are behind sign-in, so classic SEO is small in P1. But links are shared a lot (Telegram, WhatsApp, Facebook). A shared link must look good and open the right screen of the web app.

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

### 6.14.2 Shared links

- A shared link is a normal web app route (`/listings/:id`, `/shops/:id`). It opens in the browser, or in the installed web app when the link is inside its scope (Android Chrome).
- No Android App Links, iOS Universal Links or store links: there are no native apps (D-51).

### 6.14.3 What must never be indexed

- Every signed-in area (`/shop`, `/rider`, `/admin`, `/ops`, `/finance`, `/agent`, `/field`, `/settings`): `<meta name="robots" content="noindex, nofollow">`, `X-Robots-Tag: noindex`, and `robots.txt` with `Disallow: /`.
- The API: `X-Robots-Tag: noindex` on every response (doc 5).
- Share pages: `noindex` in P1 (OG previews still work) (D-41).

### 6.14.4 Security headers for web pages

- `Content-Security-Policy` with `default-src 'self'`, no inline scripts, `frame-ancestors 'none'` (stops clickjacking of dashboards).
- `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security: max-age=31536000`.
- `Permissions-Policy`: allow `geolocation` only on screens that need it.

---

## 6.15 Route map for the one web app (all roles)

**Status:** proposed in v1.3. The owner or the frontend lead must confirm it before the router is built (frontend issue #23). Screen details per route are in 6.4.

### 6.15.1 Route tree

```text
/                              buyer home (public)                  PublicLayout + BuyerShell
/search, /parts/:id, /listings/:id, /parts/:id/compare, /shops/:id, /help, /legal/:doc   public
/l/:listingId, /s/:shopId      share pages (server HTML, 6.14.1)
/sign-in, /sign-in/otp, /sign-in/mfa, /sign-up, /sign-up/social, /password/forgot, /password/reset   AuthLayout (only when signed out)
/cart, /checkout, /addresses/new, /payments/:id, /orders, /orders/:id/*, /returns, /favourites, /recent   role: customer
/settings/*, /notifications, /terms-update                                                            any signed-in role
/shop, /shop/onboard/*, /shop/orders*, /shop/parts*, /shop/returns, /shop/reviews, /shop/statements, /shop/payouts, /shop/staff, /shop/settings   role: merchant_owner, merchant_staff (owner-only: payouts, staff)
/rider, /rider/jobs/current, /rider/earnings, /rider/cash                                             role: rider
/admin, /admin/*                                                                                     role: admin_ops, super_admin (some pages super_admin only, 6.4.4)
/ops/dispatch, /ops/orders/:id/assign                                                                role: admin_ops (Dispatcher), super_admin
/finance, /finance/*                                                                                 role: finance
/agent, /agent/*                                                                                     role: call_center
/field, /field/*                                                                                     role: field_agent
*                                                                                                    not found
```

### 6.15.2 Rules

| Rule                     | Detail                                                                                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Guards                   | `PublicRoute` (signed-out only pages), `ProtectedRoute` (any signed-in user), `RoleRoute roles={[...]}` (W-13). All read `useSession()`. Wrong role: the access-denied state (6.3), not a redirect loop |
| After sign-in            | Go to the page the user came from if their role may open it (W-14), else the role home (W-12, table in 6.1)                                                                                 |
| Staff MFA                | Staff without MFA go to `/settings/mfa/setup`; the API also answers `403 MFA_REQUIRED` (FR-033)                                                                                               |
| Merchant not verified    | `/shop/*` pages other than onboarding, parts and settings show the "Under review" state (FR-071)                                                                                              |
| Several roles            | Role switcher; the last used role is kept in a cookie with no personal data (`role_hint`), and the server still checks every request                                                       |
| Lazy loading             | One lazy chunk per role area (`/shop`, `/rider`, `/admin`, `/ops`, `/finance`, `/agent`, `/field`) and per page                                                                             |
| Current code             | `ROUTES.LOGIN` is `/login` today. Rename to `/sign-in` with a redirect from `/login`. `User.role` (string) becomes `roles: Role[]` (6.20, G-1)                                               |
| Back and forward         | Lists keep filters in the URL query (`?status=pending&page=…`) so back, forward and shared links work                                                                                       |

---

## 6.16 Folders and files (web app)

This extends AGENTS.md section 5. Pages are grouped by role area. Hooks stay one file per API resource. Test files mirror the source path under `tests/`.

```text
public/
  manifest.webmanifest        name, icons (192, 512, maskable), start_url "/", display "standalone", theme #4E17A7 (FR-292)
  sw.js                       service worker: app shell cache, rider job cache, push events (W-22, W-23). Hand-written, no new dependency
  icons/                      app icons
src/
  main.tsx, App.tsx
  config/env.ts               only reader of import.meta.env (adds VITE_PUBLIC_ORIGIN)
  constants/
    index.ts                  existing: timeouts, cookie and header names
    routes.ts                 ROUTES for every role (6.15)
    roles.ts                  Role type, ROLE_HOME, ROLE_LABEL (Dispatcher for admin_ops)
    query-keys.ts             QUERY_KEYS for every resource
    statuses.ts               order, shop, delivery, payout statuses → chip label key, icon, tone (W-24)
  lib/
    axios.ts                  existing single client (CSRF, single-flight refresh) (W-10)
    api-error.ts              existing ApiClientError (W-11)
    queryClient.ts, cookies.ts, utils.ts   existing
    i18n.ts                   string lookup, English and Amharic tables (W-15)
    offline-queue.ts          IndexedDB rider queue (W-21)
    push.ts                   web push subscribe and unsubscribe (W-23)
    sw-register.ts            service worker registration and "new version" event (W-22)
    image.ts                  resize before upload (W-18)
  i18n/
    en.json, am.json          every string; same keys in both (lint check, NFR-54)
  utils/                      pure functions, no React, no I/O
    money.ts                  formatMoney, parseMoneyInput (W-01, W-02)
    number.ts                 formatPercent, formatCount, formatRating, formatDistance (W-03, W-04)
    phone.ts                  existing normalizeEthiopianPhone + formatPhone (W-05)
    plate.ts                  formatPlate (W-06)
    date.ts                   formatDateTime in Africa/Addis_Ababa (W-07)
    countdown.ts              formatCountdown (W-08)
    idempotency.ts            newIdempotencyKey (W-09)
    roles.ts                  hasRole, homeRouteFor, canOpen (W-12, W-13)
    redirect.ts               existing safeRedirectPath (W-14)
    polling.ts                pollDelay (W-17)
    csv.ts                    downloadBlob (W-20)
  hooks/                      one file per API resource (6.18)
  components/
    ui/                       shadcn/ui
    common/                   ErrorBoundary, PageLoader, StatusChip, EmptyState, ErrorState, SkeletonList, DataTable, ResponsiveDialog, KpiCard, CursorList, ConfirmDialog, UndoToast, MaskedPhone, CountdownTimer, LanguageSwitch, OfflineBanner
    layouts/                  AuthLayout, PublicLayout, AppShell (bottom bar or sidebar), RoleSwitcher
    forms/                    PhoneInput, OtpInput, PasswordInput, MoneyInput
    money/                    PriceText
    media/                    ImageCarousel
    upload/                   FileUploader
    orders/                   OrderTimeline, OrderCard
    rider/                    DeliveryCodeInput, JobStepButton, SyncQueueBanner
    admin/                    DispatchMap, ZoneEditor, AuditTable
    pwa/                      InstallPrompt, PushPermissionCard, NewVersionBanner
  pages/
    public/                   HomePage, SearchPage, PartPage, ListingPage, ComparePage, ShopPage, LegalPage, HelpPage, NotFoundPage
    auth/                     SignInPage (existing LoginPage renamed), OtpPage, MfaPage, SignUpPage, SocialCompletePage, ForgotPasswordPage, ResetPasswordPage
    buyer/                    CartPage, CheckoutPage, AddressEditPage, PaymentStatusPage, OrdersPage, OrderDetailPage, ReceiptPage, ReturnNewPage, ReviewPage, DeliveryCodePage, PickupCodePage, ReturnsPage, FavouritesPage, RecentPage
    account/                  SettingsPage, SecurityPage, SessionsPage, PrivacyPage, EmailPage, ConsentsPage, BlockedUsersPage, MyReportsPage, AddressesPage, VehiclesPage, NotificationsPage, TermsUpdatePage, MfaSetupPage
    shop/                     DashboardPage, onboard/ (BusinessStep, ShopStep, ReviewStep, PendingPage), NewOrdersPage, ShopOrdersPage, ShopOrderDetailPage, ListingsPage, PartNewPage, PartEditPage, BulkImportPage, StockAlertsPage, ShopReturnsPage, ShopReviewsPage, StatementsPage, PayoutsPage, StaffPage, ShopSettingsPage
    rider/                    RiderHomePage, JobPage, EarningsPage, CashPage
    admin/                    OverviewPage, MerchantsPage, MerchantDetailPage, OrdersPage, RidersPage, BuyersPage, DisputesPage, ModerationPage, ReviewsPage, UsersPage, UserDetailPage, ConfigPage, ZonesPage, FlagsPage, AnnouncementsPage, CatalogPage, ReportsPage, AuditPage, SmsPage, GoNoGoPage, JobsPage, StaffPage
    ops/                      DispatchPage, RiderAssignPage
    finance/                  FinanceHomePage, ReconciliationPage, DepositsPage, PayoutsPage, PayoutBatchPage, RefundsPage, CommissionPage
    agent/                    AgentSearchPage, AgentOrderPage, AgentCallsPage
    field/                    FieldHomePage, FieldShopNewPage
  routes/
    index.tsx                 router, lazy role areas (6.15)
    ProtectedRoute.tsx, PublicRoute.tsx   existing
    RoleRoute.tsx             role guard (W-13)
  store/                      Zustand, UI state only: ui.store.ts (sidebar open, language), checkout.store.ts (idempotency key of the open checkout, no personal data)
  styles/globals.css          tokens from 6.2.1, Poppins + Noto Sans Ethiopic after approval
  types/                      index.ts (existing), api/ (one file per resource, made from openapi.yaml when the backend publishes it)
tests/                        same folders as src/ (6.19)
e2e/                          Playwright journeys per role, phone and desktop projects (6.19)
```

**New dependencies (need approval first, AGENTS.md):** `@fontsource/poppins` and `@fontsource/noto-sans-ethiopic` (fonts, 6.2.1); `@axe-core/playwright` (accessibility tests). Not needed: a PWA plugin (the service worker is hand-written, small and tested) and an IndexedDB library (W-21 uses the browser API directly).

---

## 6.17 Web functions (W-01 to W-24)

Each function has one test file (6.19). Pure functions live in `utils/` and have no React, no I/O and no clock (the time is passed in).

| ID   | Function and file                                                        | Signature                                                                                          | Rules                                                                                                                                                                                                  | Edge cases (each one is a test)                                                                                                            | Tests       |
| ---- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| W-01 | `formatMoney`, `utils/money.ts`                                          | `(santim: number \| string, opts?: { lang?: 'en' \| 'am'; compact?: boolean; signed?: boolean }) => string` | Integer santim in; `Intl.NumberFormat('en-US')` with 2 decimals; non-breaking space then `ETB` (or `ብር` when `lang = 'am'`); minus is U+2212; compact only when asked (dashboards)                         | `0` → `0.00 ETB`; `-12000` → `−120.00 ETB`; `1268000000` → `12,680,000.00 ETB`; string input from BigInt; not an integer → throws          | WT-01       |
| W-02 | `parseMoneyInput`, `utils/money.ts`                                      | `(text: string) => number \| null`                                                                 | Removes commas and spaces; one dot; max 2 decimals; returns santim as an integer, built from the digits (never `parseFloat × 100`)                                                                      | `2,352.9` → `235290`; `.5` → `50`; `1.234` → null; `abc` → null; empty → null; above `Number.MAX_SAFE_INTEGER` → null                       | WT-02       |
| W-03 | `formatPercent`, `utils/number.ts`                                       | `(value: number, opts?: { signed?: boolean; decimals?: 0 \| 1 \| 2 }) => string`                    | No space before `%`; signed shows `+` or `−`                                                                                                                                                           | `4.56` signed → `+4.6%`; `-3.56` → `−3.6%`; `0` signed → `0%`                                                                               | WT-03       |
| W-04 | `formatCount`, `formatRating`, `formatDistance`, `utils/number.ts`       | `(n: number) => string` each                                                                       | Counts with commas; rating 1 decimal with count `4.6 (128)`; no rating → "New"; distance 1 decimal `km`                                                                                                  | `1204` → `1,204`; rating null → `New`; `0.04 km` → `0.0 km`                                                                                  | WT-04       |
| W-05 | `formatPhone`, `utils/phone.ts`                                          | `(e164: string, opts?: { masked?: boolean }) => string`                                            | `+251 91 234 5678`; masked `+251 9•• ••• 678`. Input normalising stays in `normalizeEthiopianPhone`                                                                                                     | `07…` numbers; not E.164 → returns input unchanged and reports in dev                                                                     | WT-05       |
| W-06 | `formatPlate`, `utils/plate.ts`                                          | `(plate: string, vehicleType?: string) => string`                                                  | Type and plate as two parts `SUV · ET 123-ABCD` (6.9.2 F13)                                                                                                                                            | No type; lower case input → upper case                                                                                                    | WT-06       |
| W-07 | `formatDateTime`, `utils/date.ts`                                        | `(iso: string, style: 'date' \| 'dateTime' \| 'time' \| 'relative', now?: Date, lang?) => string`  | Always `Africa/Addis_Ababa` (FR-051); `29 Dec 2026, 14:30`; relative "5 min ago" from string table                                                                                                       | 23:50 UTC is next day in Addis; invalid date → `—`                                                                                         | WT-07       |
| W-08 | `formatCountdown`, `utils/countdown.ts`                                  | `(msLeft: number, windowMs: number) => string`                                                     | `mm:ss`; clamps to `0..windowMs` (never above the window, SRS section 8 item 12)                                                                                                                         | negative → `00:00`; above window → window; 59.9 s → `00:59`                                                                                 | WT-08       |
| W-09 | `newIdempotencyKey`, `utils/idempotency.ts` + `useIdempotencyKey`        | `() => string` (UUID v4 from `crypto.randomUUID`); hook `(deps: unknown[]) => string`               | One key per user action; the hook keeps the key until `deps` change (cart, address, amount, payment method) (doc 5, 5.1.3)                                                                              | re-render keeps the key; deps change → new key; retry after timeout uses the same key                                                     | WT-09       |
| W-10 | request and refresh interceptors, `lib/axios.ts` (exists)               | —                                                                                                  | CSRF header on writes; one refresh for all parallel 401s; retry once; never an `Authorization` header                                                                                                  | refresh fails → session expired handler once; `/auth/*` never refreshes; 3 parallel 401s → 1 refresh                                       | WT-10       |
| W-11 | `toApiClientError` (exists) + `messageKeyFor`, `lib/api-error.ts`        | `messageKeyFor(err: ApiClientError) => string`                                                     | Maps `errorCode` to a string key (6.6). Never shows the server `message`. Unknown code → generic key + `requestId`                                                                                      | network, timeout, 409 `CHANGED_BY_OTHER`, 422 with `details[]` field errors                                                               | WT-11       |
| W-12 | `homeRouteFor`, `hasRole`, `utils/roles.ts`                              | `(roles: Role[], lastRole?: Role) => string`; `(user, role) => boolean`                            | Table in 6.1. Several roles: last used role if still held, else the order staff → merchant → rider → buyer                                                                                               | empty roles → `/`; `admin_ops` → `/admin`; lost role → falls back                                                                   | WT-12       |
| W-13 | `canOpen`, `utils/roles.ts` + `RoleRoute.tsx`                            | `(path: string, roles: Role[]) => boolean`                                                        | Matches the route prefix table (6.15.1); owner-only merchant pages; super-admin-only admin pages                                                                                                         | `/shop/payouts` for `merchant_staff` → false; `/admin/jobs` for `admin_ops` → false                                                            | WT-13       |
| W-14 | `safeRedirectPath`, `utils/redirect.ts` (exists)                        | existing                                                                                           | Same-app paths only; plus: the target must pass `canOpen` for the new user, else role home                                                                                                               | `//evil.com`; `https://…`; buyer sent to `/admin` after sign-in → `/`                                                                       | WT-14       |
| W-15 | `t`, `lib/i18n.ts`                                                       | `(key: string, params?: Record<string, string \| number>) => string`                               | Amharic table first when chosen, English fallback, missing key shows the key in dev and English in production; `{count}` plural rules                                                                    | missing Amharic key; param missing; plural 0, 1, many                                                                                     | WT-15       |
| W-16 | `QUERY_KEYS`, `constants/query-keys.ts`                                  | key factories, e.g. `orders.list(filters)`                                                         | Every query key comes from here; a mutation invalidates by prefix                                                                                                                                      | filters object order does not change the key                                                                                              | WT-16       |
| W-17 | `pollDelay`, `utils/polling.ts`                                          | `(attempt: number, hidden: boolean, baseMs = 15000, maxMs = 60000) => number \| false`             | Doubles each attempt up to max; returns `false` while the tab is hidden (polling stops)                                                                                                                  | attempt 0 → base; large attempt → max; hidden → false                                                                                     | WT-17       |
| W-18 | `resizeImage`, `lib/image.ts`                                            | `(file: File, maxSide = 1600, quality = 0.82) => Promise<Blob>`                                     | Canvas resize keeping the ratio, JPEG or WebP out, strips EXIF by re-encoding (FR-241); rejects non-images before upload                                                                                  | small image not enlarged; HEIC not supported → clear message; 25 MB file → message, no crash                                              | WT-18       |
| W-19 | `useUpload`, `hooks/useUploads.ts`                                       | `upload(file, purpose) => Promise<UploadRef>` with progress                                        | `POST /uploads` → PUT to the signed URL → `POST /uploads/:id/complete`; one Idempotency-Key per file; cancel and retry                                                                                    | signed URL expired → new one; complete returns `processing` → poll; quota 422                                                            | WT-19       |
| W-20 | `downloadBlob`, `utils/csv.ts`                                           | `(blob: Blob, fileName: string) => void`                                                           | Used for CSV and PDF exports; file name `meda-<report>-<yyyy-mm-dd>.csv`                                                                                                                                 | names with spaces; large file                                                                                                             | WT-20       |
| W-21 | `offlineQueue`, `lib/offline-queue.ts`                                   | `enqueue(event: RiderEvent)`, `list()`, `flush(send: (batch) => Promise<SyncResult[]>)`, `clear()` | IndexedDB store `rider-queue`; each event has `clientEventId`, `type`, `deliveryId`, `occurredAt`, payload; **no tokens, names or phones**; flush in `occurredAt` order, max 50 per `/rider/sync` call; remove events marked `accepted` or `duplicate`; keep `rejected` and show them; stop on 401 | browser closed mid-flush; same event twice; 401 during flush; sign-out with queued events (warn, then clear); IndexedDB not available → online only with a message | WT-21       |
| W-22 | `registerServiceWorker`, `lib/sw-register.ts` + `public/sw.js`          | `(onNewVersion: () => void) => void`                                                               | Registers `sw.js` in production only; caches the app shell and static files; caches `GET /rider/jobs/current` only; never caches `/auth/*` or other API data; new build → `onNewVersion` (banner, NFR-66) | update while a form is open keeps the data; first visit offline → offline page                                                             | WT-22       |
| W-23 | `subscribePush`, `unsubscribePush`, `lib/push.ts`                        | `(vapidPublicKey: string) => Promise<'subscribed' \| 'denied' \| 'unsupported'>`                    | Asks permission only after the user taps "Turn on" on `PushPermissionCard`; sends the subscription to `POST /users/me/push-subscriptions`; sign-out deletes it (FR-294)                                   | permission denied; iPhone without "Add to Home Screen" → `unsupported` with help text; subscription changed by the browser                | WT-23       |
| W-24 | `statusView`, `constants/statuses.ts`                                    | `(kind: 'order' \| 'shop' \| 'delivery' \| 'payout' \| 'return', status: string) => { labelKey; icon; tone }` | One map for every status chip (text + icon, NFR-45); tones use tokens that pass contrast (6.2.1)                                                                                                         | unknown status → neutral chip with the raw value in dev                                                                                   | WT-24       |

---

## 6.18 Hooks and API calls per screen

One hook file per API resource (AGENTS.md section 5). Endpoints are from doc 5. Hooks marked **G** need an endpoint added in doc 5 v1.3 (5.2.18).

| Hook file                  | Hooks                                                                                     | Endpoints (doc 5)                                                                                           | Screens (6.4)                                                         |
| -------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `useAuth.ts` (exists)      | useSignIn, useVerifyMfa, useRequestOtp, useVerifyOtp, useRegister, useSignOut, useResetPassword | `/auth/login/password`, `/auth/login/otp`, `/auth/mfa/totp/*`, `/auth/otp/request`, `/auth/otp/verify`, `/auth/register`, `/auth/logout`, `/auth/password/*` | signin, otp, register, forgot, reset, admin-login                     |
| `useSession.ts` (exists)   | useSession                                                                                | `GET /users/me` (with `roles[]`, G-1)                                                                       | every guard and shell                                                 |
| `useAppConfig.ts`          | useAppConfig                                                                              | `GET /app-config`                                                                                           | app start, maintenance, announcements, push key                       |
| `useAccount.ts`            | useProfile, useSessions, useRevokeSession, useConsents, useEmail, useBlocks, useDataRequest | `/users/me*`, `/auth/sessions*`, `/users/me/consents*`, `/users/me/email*`, `/users/me/blocks*`, `/users/me/data-requests*` | settings, security, sessions, privacy, email, consents, blocked-users |
| `usePush.ts`               | usePushSubscription (**G**)                                                               | `POST /users/me/push-subscriptions`, `DELETE /users/me/push-subscriptions/:id`                              | settings, merchant and rider home                                     |
| `useCatalog.ts`            | useHome, useSearch, usePart, useListing, useShop, useVehicles                             | `/home`, `/search`, `/parts/:id`, `/listings/:id`, `/shops/:id`, `/catalog/*`                               | home, search, part, product, compare, shop, vehicle-picker            |
| `useCart.ts`               | useCart, useCartMutations, useQuote                                                       | `/cart*`, `/checkout/quote`                                                                                 | cart, checkout                                                        |
| `useOrders.ts`             | usePlaceOrder, useOrders, useOrder, useCancelOrder, useMyDeliveryCode, useReceipt         | `/orders*`, `/orders/:id/delivery-code`                                                                     | checkout, orders, order-detail, delivery-code, pickup-code, receipt   |
| `usePayments.ts`           | usePayment, useStartPayment, useRecheckPayment                                            | `/payments/:id*`                                                                                            | payment-status                                                        |
| `useReturns.ts`            | useCreateReturn, useMyReturns, useShopReturns (**G**), useRespondReturn                   | `/orders/:id/returns`, `/returns*`, `GET /shop-returns`                                                     | return-new, returns (buyer and merchant)                              |
| `useReviews.ts`            | useRateMerchant, useRateRider, useShopReviews, useReplyReview                             | `/orders/:id/rate-*`, `GET /shops/:id/reviews`, `/shop-reviews/:id/reply`                                                               | review, merchant reviews                                              |
| `useNotifications.ts`      | useNotifications, useMarkRead                                                             | `/notifications*`                                                                                           | notifications                                                         |
| `useUploads.ts`            | useUpload (W-19)                                                                          | `/uploads*`                                                                                                 | part-new, onboarding, return-new, field-shop                          |
| `useShop.ts`               | useOnboarding, useShopDashboard, useShopSettings, useShopStaff, useStatements, useShopPayouts (**G**) | `/shops/me*`, `GET /shops/me/payouts`                                                       | onboard-1 to 3, pending, dashboard, shop-settings, staff, statements, payouts |
| `useListings.ts`           | useMyListings, useSaveListing, useBulkImport, useBulkUpdate, useStockAlerts               | `/shops/me/listings*`                                                                                       | listings, part-new, part-edit, bulk-import, stock-alerts              |
| `useShopOrders.ts`         | useShopOrders, useAcceptOrder, useRejectOrder, useHandOver                                | `/shop-orders*`                                                                                             | new-orders, merchant orders, order-detail                             |
| `useRider.ts`              | useRiderStatus, useOffers, useAcceptOffer, useRiderJob, useRiderStep, useDeliveryCode, useCash, useEarnings, useRiderSync | `/rider/*` incl. `POST /rider/sync` (W-21)                                     | rider-home, offer, job, earnings, cash, queue                         |
| `useOps.ts`                | useDispatchBoard, useRiderCandidates (**G**), useAssignRider                              | `/ops/*`, `GET /ops/orders/:id/rider-candidates`                                                            | dispatch, rider-assign, overview                                      |
| `useAdmin.ts`              | useOverview, useMerchants, useMerchantDecision, useRiders, useBuyers (**G**), useUsers, useSuspend, useDisputes (**G**), useModeration, useConfig, useZones, useFlags, useAnnouncements (**G**), useFitment (**G**), useAudit, useSmsFailures, useResendSms (**G**), useGoNoGo, useJobs, useStaff (**G**), useReportedReviews (**G**) | `/admin/*` (merchants are `/admin/shops*`, flags are `/admin/feature-flags*`)                                                      | every page in 6.4.4 under `/admin`                                    |
| `useAnalytics.ts`          | useReport (**G**)                                                                         | `GET /admin/analytics/:reportType` (CSV with `format=csv`)                                                  | reports, go-no-go, overview                                           |
| `useFinance.ts`            | useFinanceSummary (**G**), useCashReconciliation, useCashDeposits, usePayoutBatches, usePayoutBatch (**G**), useApproveBatch, useRefunds (**G**), useMonthlyCommission | `/finance/*` (`cash-reconciliation`, `cash-deposits`, `monthly-commission`, `refunds`)                                                 | finance-home and every finance page                                   |
| `useAgent.ts`              | useAgentSearch, useAssistedOrder, useCallLog                                              | `/agent/*`                                                                                                  | agent-search, agent-order, agent-calls                                |
| `useField.ts`              | useFieldDrafts (**G**), useCreateShopDraft                                                | `GET`, `POST /field/shops`, `/field/shops/:id/stock-photos`                                                                                                 | field-home, field-shop                                                |

---

## 6.19 Web test plan and test IDs

### 6.19.1 Tools and where tests live

| Level          | Tool                                   | Folder                                                        | Runs                      |
| -------------- | -------------------------------------- | ------------------------------------------------------------- | ------------------------- |
| Unit           | Vitest                                 | `tests/utils/`, `tests/lib/`, `tests/constants/`              | every PR                  |
| Hook           | Vitest + Testing Library + Axios mock adapter (`tests/helpers/mock-adapter.ts`) | `tests/hooks/`                    | every PR                  |
| Component, page | Vitest + Testing Library (`tests/helpers/render.tsx`)  | `tests/components/`, `tests/pages/<area>/`                    | every PR                  |
| End-to-end     | Playwright, two projects: `phone` (360 × 800, touch) and `desktop` (1440 × 900) | `e2e/<role>/*.spec.ts`                      | PR (smoke), nightly (all) |
| Accessibility  | axe in Playwright (`@axe-core/playwright`, after approval) | inside each E2E spec                           | nightly                   |

**Coverage targets:** `utils/` and `lib/` 90 percent lines; hooks and pages 70 percent; money, offline queue and auth code 100 percent of the listed edge cases.

**Rule:** every page test checks the states in 6.3 that the page has (loading, empty, error, offline, access denied), and renders at 360 px and 1440 px (the `render` helper takes a `viewport` option).

### 6.19.2 Test IDs

| ID           | File                                         | What it proves                                                                                    |
| ------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| WT-01, WT-02 | `tests/utils/money.test.ts`                  | Every row of 6.2.3a for money, including the cart example `4715 − 3159 + 2583 = 4139` shown as `41.39 ETB` |
| WT-03, WT-04 | `tests/utils/number.test.ts`                 | Percent, counts, rating, distance rows of 6.2.3a                                                   |
| WT-05        | `tests/utils/phone.test.ts` (exists, extend)  | Normalise and display, masked display                                                              |
| WT-06        | `tests/utils/plate.test.ts`                  | Plate rule                                                                                        |
| WT-07        | `tests/utils/date.test.ts`                   | Addis time zone, day change at 21:00 UTC                                                          |
| WT-08        | `tests/utils/countdown.test.ts`              | Clamp and format                                                                                  |
| WT-09        | `tests/utils/idempotency.test.ts`, `tests/hooks/useIdempotencyKey.test.tsx` | Same key on retry, new key on change                                  |
| WT-10        | `tests/lib/axios.test.ts` (exists)           | CSRF, single-flight refresh, no Authorization header                                              |
| WT-11        | `tests/lib/api-error.test.ts` (exists, extend) | Error code to message key, never the server message                                             |
| WT-12, WT-13 | `tests/utils/roles.test.ts`, `tests/routes/RoleRoute.test.tsx` | Role home, route access per role, access-denied state                           |
| WT-14        | `tests/utils/redirect.test.ts` (exists, extend) | Redirect only to pages the role may open                                                       |
| WT-15        | `tests/lib/i18n.test.ts`; lint script compares `en.json` and `am.json` keys | Fallback and plurals; same keys                                  |
| WT-16        | `tests/constants/query-keys.test.ts`         | Stable keys                                                                                       |
| WT-17        | `tests/utils/polling.test.ts`                | Backoff and pause when hidden                                                                     |
| WT-18, WT-19 | `tests/lib/image.test.ts`, `tests/hooks/useUploads.test.tsx` | Resize, upload steps, retry                                                      |
| WT-20        | `tests/utils/csv.test.ts`                    | File names                                                                                        |
| WT-21        | `tests/lib/offline-queue.test.ts` (with `fake-indexeddb` only if approved, else an in-memory adapter behind the same interface) | Order, duplicates, 401 stop, clear on sign-out, no personal data stored |
| WT-22        | `tests/lib/sw-register.test.ts`; E2E `e2e/rider/offline.spec.ts` | New version event; cache rules                                            |
| WT-23        | `tests/lib/push.test.ts`                     | Permission flows and API calls                                                                    |
| WT-24        | `tests/constants/statuses.test.ts`           | Every status of doc 4 has a chip                                                                  |
| WT-30        | `tests/components/layouts/AppShell.test.tsx` | Bottom bar at 360 px, sidebar at 1440 px, items per role                                          |
| WT-31        | `tests/components/common/DataTable.test.tsx` | Table on desktop, cards on phone, sticky first column, empty and loading states                    |
| WT-32        | `tests/pages/buyer/CheckoutPage.test.tsx`    | Server totals shown, button disabled while sending, same key on retry, COD limit and zone errors   |
| WT-33        | `tests/pages/shop/NewOrdersPage.test.tsx`    | Countdown, accept with short stock, reject reason required                                         |
| WT-34        | `tests/pages/rider/JobPage.test.tsx`         | Steps in order, offline tag, code lock after 5                                                    |
| WT-35        | `tests/pages/admin/BuyersPage.test.tsx`      | Buyer type filter, masked phones                                                                  |
| WT-36        | `tests/pages/finance/PayoutBatchPage.test.tsx` | Four-eyes: maker cannot approve                                                                 |

### 6.19.3 End-to-end specs (doc 9, 9.12 and 9.22.8)

| Spec file                          | Journey                                   | Doc 9 ID         |
| ---------------------------------- | ----------------------------------------- | ---------------- |
| `e2e/auth.spec.ts` (exists)        | Sign-in, MFA step, sign-out, role home    | T-API-01, T-WEB-02 |
| `e2e/buyer/order-cod.spec.ts`      | Sign-up and first order, cash on delivery | E2E-01           |
| `e2e/buyer/order-telebirr.spec.ts` | Order with Telebirr sandbox               | E2E-02           |
| `e2e/shop/onboarding.spec.ts`      | Merchant onboarding to approval           | E2E-03           |
| `e2e/shop/accept-handover.spec.ts` | Accept and hand over                      | E2E-04           |
| `e2e/rider/deliver.spec.ts`        | Delivery with code and cash               | E2E-05           |
| `e2e/rider/offline.spec.ts`        | Offline queue and sync                    | T-WEB-04 to T-WEB-06 |
| `e2e/buyer/return.spec.ts`         | Return and refund                         | E2E-06           |
| `e2e/finance/payout.spec.ts`       | Payout batch with four-eyes               | E2E-07           |
| `e2e/agent/assisted-order.spec.ts` | Call-center order                         | E2E-08           |
| `e2e/layout.spec.ts`               | Every route at 360, 768, 1024, 1440 px    | T-WEB-01         |

Every spec runs in both Playwright projects (`phone`, `desktop`). Test data uses fake people only (for example "Abebe Kebede", `+251 911 000 001`).

---

## 6.20 API gaps and open questions found while mapping screens

### 6.20.1 API gaps (added to doc 5 in v1.3, 5.2.18)

| #    | Screen                              | Gap                                                                                       | Now in doc 5                                         |
| ---- | ----------------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| G-1  | Every guard and shell               | `GET /users/me` shape was not defined; the web needs every role, not one `role` string    | `GET /users/me` response (5.2.18 rules)              |
| G-2  | Settings, merchant and rider home   | Web push subscription                                                                     | `POST`, `DELETE /users/me/push-subscriptions`        |
| G-3  | Admin Buyers                        | Buyers list with type filter                                                              | `GET /admin/buyers`                                  |
| G-4  | Admin Staff                         | Staff list, invite by SMS, revoke                                                         | `/admin/staff*`                                      |
| G-5  | Finance home                        | Summary cards                                                                             | `GET /finance/summary`                               |
| G-6  | Finance payout batch                | One batch with its lines                                                                  | `GET /finance/payout-batches/:id`                    |
| G-7  | Admin disputes                      | Disputes list                                                                             | `GET /admin/disputes`                                |
| G-8  | Admin announcements                 | Announcements list                                                                        | `GET /admin/announcements`                           |
| G-9  | Admin SMS                           | Resend one failed SMS                                                                     | `POST /admin/sms-deliveries/:id/resend`              |
| G-10 | Reports, go/no-go                   | Report data and CSV (`/admin/reports` is abuse reports)                                   | `GET /admin/analytics/:reportType`                   |
| G-11 | Catalog                             | Fitment list, add, correct                                                                | `/admin/fitment*`                                    |
| G-12 | Merchant payouts                    | Payout history                                                                            | `GET /shops/me/payouts`                              |
| G-13 | Merchant returns                    | Returns list                                                                              | `GET /shop-returns`                                  |
| G-14 | Rider assignment                    | Candidate riders with distance, jobs, rating, cash                                        | `GET /ops/orders/:id/rider-candidates`               |
| G-15 | Admin reviews                       | List of reported and hidden reviews                                                       | `GET /admin/reviews`                                 |
| G-16 | Finance refunds                     | Refund queue (only create and approve existed)                                            | `GET /finance/refunds`                               |
| G-17 | Field agent home                    | My shop drafts                                                                            | `GET /field/shops`                                   |

### 6.20.2 Open questions for the owner

| #   | Question                                                                                           | Why it matters                                                         | Proposal                                                                 |
| --- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Q-1 | Payouts: weekly (FR-226) or twice weekly (admin design)?                                           | Payout job, statements and the Finance page                            | Keep it a config value; set the pilot value before the first batch       |
| Q-2 | Delivery zones: map polygons (FR-233) or area lists with a flat fee (admin design)?                | Zone editor, address check and the fee                                 | Area lists (sub-city, woreda) with a flat fee in P1; polygons later      |
| Q-3 | Fonts: Poppins (Figma) + Noto Sans Ethiopic for Amharic, as packages in the app?                   | Two new dependencies (AGENTS.md)                                       | Yes, self-hosted (no font service, CSP stays `'self'`)                   |
| Q-4 | Route map in 6.15                                                                                  | Every page depends on it                                               | Accept as written                                                         |
| Q-5 | The admin design has separate "Admin" and "Dispatcher" roles, but the database has one role, `admin_ops` (D-55) | Staff invite page and route access | Keep one role in P1; add a separate dispatcher role only if the pilot team needs to limit what dispatchers see |
