# 5. API Specification

**Project:** Meda Garage · **Status:** Final draft v1.3 (web app only, Phase 1 only, D-51 to D-56; earlier: D-6, D-37) · **Date:** 29 Dec 2026
**Phase:** P1 only (D-52). **Clients:** one web app for every role (D-51). There are no mobile clients, so there are no Bearer tokens and no app-version check.

**Change log v1.3:** auth is cookie-only for every role (D-1 updated by D-51); `426 APP_UPDATE_REQUIRED` and `X-App-Version` removed; `/devices` replaced by web push subscriptions (D-54); P2 path list removed (D-52); new endpoints in 5.2.18 for the admin designs and the screens in doc 6 (buyers, staff, finance summary, payout batch detail, disputes list, announcements list, SMS resend, analytics reports, fitment edits, merchant payouts and returns lists, rider candidates).
**Depends on:** 3. Use Cases, 4. Database · SRS section 2, 3 (NFR-17 to NFR-26, NFR-58, NFR-65)
**Feeds into:** Controllers and routes (doc 7), function spec (doc 8), API tests (doc 9)

> Backend PR reviewers: use this doc with the PR checklist. If the shipped endpoint does not match this doc, either fix the code or change this doc in the same PR. Never leave them different.

---

## 5.1 Conventions (apply to every endpoint)

| Topic                 | Rule                                                                                                                                                                                                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Base path             | `/api/v1`. Breaking changes need `/api/v2`. Exception: `/health`, `/ready` and `/version` are at the root, outside the version path, so load balancers and uptime monitors never depend on an API version.                                                                                                                     |
| Format                | JSON in and out (`application/json`). Uploads use `multipart/form-data` or a signed upload URL.                                                                                                                                                                                                                                |
| Time                  | ISO 8601 in UTC (`2026-12-28T09:30:00Z`). Apps show Addis time (FR-051).                                                                                                                                                                                                                                                       |
| Money                 | Integer santim fields ending in `Santim`. Example: `"grandTotalSantim": 235296` means 2,352.96 ETB.                                                                                                                                                                                                                            |
| IDs                   | UUID strings. Order numbers are human-readable strings and are used only for lookup by number.                                                                                                                                                                                                                                 |
| Success envelope      | `{ "statusCode": 200, "success": true, "message": "…", "data": { … } }`                                                                                                                                                                                                                                                        |
| Error envelope        | `{ "statusCode": 422, "success": false, "message": "…", "errorCode": "INSUFFICIENT_STOCK", "details": [ … ], "requestId": "…" }`. Note: the current code returns `errors: string[]` and no `errorCode` or `requestId` (doc 10, C-07). `details` items are objects `{ field?, rule?, itemId?, message }`, never free text only. |
| Messages              | Short, in English, for developers and logs. The app never shows `message` to users; it shows its own English or Amharic text for the `errorCode` (NFR-54).                                                                                                                                                                     |
| Language              | `Accept-Language: am` or `en`. Affects notification, SMS and receipt text only.                                                                                                                                                                                                                                                |
| Pagination            | Cursor based: `?limit=20&cursor=…`. Response has `nextCursor` (null at the end). Max `limit` 50.                                                                                                                                                                                                                               |
| Filtering and sorting | `?status=placed&sort=-placedAt`. Only fields listed in this doc are allowed. Others return 400.                                                                                                                                                                                                                                |
| Field selection       | Not used in P1. Each endpoint returns a fixed shape.                                                                                                                                                                                                                                                                           |
| Idempotency           | Every `POST` that creates money, orders, deliveries, returns or uploads needs an `Idempotency-Key` header (UUID). Same key and same body returns the saved response. Same key and different body returns 422. Keys live 24 hours (doc 4, `IdempotencyKey`). Full rules for every write path: 5.1.3.                            |
| Versioning            | URL version `/api/v1`. The web app and the API are released together; the API stays backward compatible for one release so open pages keep working until they reload (NFR-66). |
| Timeouts              | Client timeout 15 s (NFR-58). Server handles external calls with a 10 s timeout and a retry policy (doc 8).                                                                                                                                                                                                                    |
| Request ID            | The server always makes its own `X-Request-Id` (UUID), returns it, and writes it to every log line (NFR-60). A client `X-Request-Id` is kept as `clientRequestId` only if it is a valid UUID; anything else is ignored (stops log injection).                                                                                  |
| Client IP             | Read only through the known proxy hops (`trust proxy` = exact hop count, NFR-72). Never read `X-Forwarded-For` directly.                                                                                                                                                                                                       |
| Caching               | Authenticated responses: `Cache-Control: no-store`. Public catalog reads (`/home`, `/catalog/*`, `/parts/*`, `/listings/:id`, `/shops/:id`): `Cache-Control: public, max-age=60` and `ETag` (NFR-73).                                                                                                                          |
| Indexing              | Every API response has `X-Robots-Tag: noindex` (FR-285).                                                                                                                                                                                                                                                                       |
| Body size             | Default JSON limit 16 KB. `/rider/sync` and `/shops/me/listings/bulk-update`: 100 KB. Webhooks: raw body, 64 KB. Files never go through the API body; they use signed upload URLs (`/uploads`).                                                                                                                                |
| CORS                  | Web dashboards only. Exact origins from config (`CORS_ORIGINS`), never `*`, also in development. Note: the current code uses `*` in development with credentials and placeholder domains in production (doc 10, C-02).                                                                                                         |
| Rate limits           | Per IP and per account. Limits are in 5.4. Response `429` includes `Retry-After` seconds.                                                                                                                                                                                                                                      |

### 5.1.1 Authentication (D-1, D-51)

- **Every role uses the web app (D-51):** customers, merchants, riders and staff. Access and refresh tokens in `httpOnly`, `Secure`, `SameSite=Strict` cookies. State-changing web requests also send an `X-CSRF-Token` header that must match a non-httpOnly `csrf` cookie (double submit). Missing or wrong: 403 `CSRF_FAILED`.
- **Device id for limits (FR-006, FR-025, NFR-72):** browsers have no device id, so the API sets a random `did` cookie (httpOnly, `Secure`, `SameSite=Strict`, 1 year) on the first request that lacks it and reads the device id only from that cookie. A `deviceId` sent in a request body is ignored. Clearing cookies gives a new id, so phone and account limits stay the main protection.
- No `Authorization: Bearer` header is accepted from browsers. Tokens are never readable by JavaScript and never stored in browser storage (NFR-31).
- The installable web app (PWA) uses the same cookies. Its service worker never caches responses from `/auth/*` or any response that contains personal data, except the rider's current job (FR-292).
- Access token: JWT, 15 minutes (NFR-19), algorithm `HS256` pinned on verify, `iss` = `meda-garage-api`, `aud` = `meda-garage-apps`, `kid` header for key rotation. Claims: user id, role list, session id. The current code issues 7-day tokens without these checks (doc 10, C-03, C-04). Refresh token rotates on every use. Reuse of an old refresh token revokes the whole family and signs the user out everywhere (NFR-19, DB `Session.familyId`).
- Staff roles (Admin, Finance, Call center, Field agent, Super admin) need TOTP MFA before any non-auth endpoint works (FR-033). A session without MFA gets `403 MFA_REQUIRED`.
- Every protected endpoint checks: (1) token valid, (2) account status is `active` (read from the database with at most a 30-second cache, so FR-035 and FR-036 work within 60 s), (3) role grants the action, (4) the resource belongs to the caller or the caller's shop (NFR-21, checklist 2.2). The role check happens on the server every time (FR-035).

### 5.1.2 Public and protected

- **Public:** health, search, product and shop pages, catalog reads, auth flows, legal documents, app config, share-page data, webhooks (with signature).
- **Protected:** everything else. Anonymous users get `401 UNAUTHENTICATED`.

### 5.1.3 Idempotency (every write path)

**Why:** on 3G a reply can be lost, a user can tap twice, a rider's phone can resend its offline queue, Telebirr can send the same callback many times, and a job can run again after a crash. Each of these must change data **once**. "Idempotent" means: doing the same request again gives the same result and changes nothing more.

**Client rules (web app)**

- Make one `Idempotency-Key` (UUID v4) per user action, **before** the first send. Reuse the same key on every retry of that action, including after a timeout or a page reload (keep it with the pending action). Make a new key only when the user changes the action (cart, address, amount, payment method).
- Rider offline actions carry a `clientEventId` (UUID) made when the action happens, kept in the browser queue (IndexedDB, action data only) until the server answers (FR-293).

**Server rules**

- The key is scoped to user + route. Stored with a hash of the request body for 24 hours (doc 4 `IdempotencyKey`).
- Same key, same body, first request finished: return the saved status and body with `Idempotent-Replayed: true`. Nothing runs again.
- Same key, same body, first request still running: the second waits on the unique insert (max 10 s), then returns the saved result; if the first is still running after that, 409 `REQUEST_IN_PROGRESS` with `Retry-After: 2`.
- Same key, different body: 422 `IDEMPOTENCY_KEY_REUSED`.
- First request failed with a 4xx: the error is saved and replayed. With a 5xx or a crash: nothing is saved, so the retry runs again safely (everything was in one transaction that rolled back).
- Side effects after commit (provider calls, notifications) use their own keys (below), so a replay never repeats them.

**Map of every write that changes money, stock or state**

| Action                                                                                   | How a repeat is detected                                                                                                             | What the repeat gets                                                                                     |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `POST /orders`, `POST /agent/orders`                                                     | `Idempotency-Key` + `Order` unique (`customerId`, `idempotencyKey`) (DB-04)                                                          | Same order, 201, `Idempotent-Replayed: true`                                                             |
| `POST /orders/:id/returns`                                                               | `Idempotency-Key` + one return per order                                                                                             | Same return                                                                                              |
| `POST /uploads`                                                                          | `Idempotency-Key` + same owner and checksum                                                                                          | Same upload                                                                                              |
| `POST /payments/:id/start`                                                               | One open checkout per payment; our payment id is sent to Telebirr as the merchant order id, so Telebirr also rejects a second charge | Same `checkoutUrl` while valid, else 409 `PAYMENT_ALREADY_STARTED`                                       |
| Telebirr callback (`POST /webhooks/telebirr`)                                            | `PaymentEvent` unique (`provider`, `providerEventId`) + `processedAt` (DB-18)                                                        | 200, no change                                                                                           |
| Payment becomes `paid` (callback, re-check job or recheck button, whichever comes first) | `UPDATE Payment … WHERE status = 'pending'`                                                                                          | No change; current status returned                                                                       |
| Stock reserve, consume, release, restock                                                 | `StockMovement` unique (`orderItemId`, `kind`) (DB-28)                                                                               | No change                                                                                                |
| Ledger postings                                                                          | `entryGroupId` from the business event, unique (`entryGroupId`, `account`, `direction`) (DB-27)                                      | No second posting                                                                                        |
| Merchant accept or reject                                                                | Order status + `version`                                                                                                             | Same actor repeating the same action: 200 with the current order. Different action or stale version: 409 |
| Rider steps, delivery code, cash (online or offline sync)                                | `DeliveryEvent` unique `clientEventId`; `CashEntry` unique per order (DB-22)                                                         | Current state, no new event                                                                              |
| Rider accepts an offer                                                                   | `UPDATE Delivery … WHERE riderId IS NULL`                                                                                            | Same rider again: 200 with the job. Other rider: 409 `ALREADY_TAKEN`                                     |
| Refund to provider                                                                       | Our refund id sent as the provider request id; every retry asks the provider for the status first (doc 8 F-37)                       | No second refund                                                                                         |
| Payout send                                                                              | `Payout` unique (`batchId`, `shopId`); our payout id as provider reference; status checked before any retry                          | No second payout                                                                                         |
| Promo redemption                                                                         | `PromoRedemption` unique per order (DB-23)                                                                                           | No second use                                                                                            |
| Notifications and SMS                                                                    | `Notification.dedupeKey` unique per user (DB-19)                                                                                     | No second message                                                                                        |
| Jobs                                                                                     | `Job.dedupeKey`; every handler is safe to run twice                                                                                  | No second effect                                                                                         |
| Bulk import                                                                              | Upsert on (`shopId`, `partId`, `condition`) (DB-07)                                                                                  | Same listings, updated not duplicated                                                                    |
| Registration, phone change                                                               | `User.phoneBlindIndex` unique (DB-24)                                                                                                | 409 `PHONE_ALREADY_REGISTERED`                                                                           |

Not idempotent on purpose: `POST /auth/otp/request` (each call sends a new code; protected by rate limits and the per-number lock instead).

---

## 5.2 Endpoint table (quick reference)

Legend for Auth: **P** = public, **U** = any signed-in user, **C** = Customer, **M** = Merchant owner or staff, **R** = Rider, **A** = admin_ops or super_admin (see doc 4 roles), **F** = Finance, **G** = call-center agent, **FA** = field agent, **W** = webhook (signature).
Only P1 endpoints exist (D-52).

### 5.2.1 Auth and sessions

| Method | Path                       | Auth                         | Use case | FR                                             | Phase |
| ------ | -------------------------- | ---------------------------- | -------- | ---------------------------------------------- | ----- |
| POST   | /auth/otp/request          | P                            | UC-01    | FR-001 to FR-006                               | P1    |
| POST   | /auth/otp/verify           | P                            | UC-01    | FR-004, FR-007, FR-008                         | P1    |
| POST   | /auth/register             | P (needs verified OTP token) | UC-01    | FR-003, FR-009, FR-010, FR-250, FR-251, FR-257 | P1    |
| POST   | /auth/login/password       | P                            | UC-01    | FR-013, FR-024, FR-025                         | P1    |
| POST   | /auth/login/otp            | P                            | UC-01    | FR-014                                         | P1    |
| POST   | /auth/social/google        | P                            | UC-01    | FR-015, FR-018                                 | P1    |
| POST   | /auth/social/facebook      | P                            | UC-01    | FR-016, FR-018                                 | P1    |
| POST   | /auth/social/complete      | P (social sign-up token)     | UC-01    | FR-017                                         | P1    |
| POST   | /auth/social/link          | U                            | UC-02    | FR-018, FR-019                                 | P1    |
| DELETE | /auth/social/:provider     | U                            | UC-02    | FR-019                                         | P1    |
| POST   | /auth/refresh              | P (refresh token)            | UC-01    | NFR-19                                         | P1    |
| POST   | /auth/logout               | U                            | UC-01    | FR-027                                         | P1    |
| POST   | /auth/logout-all           | U                            | UC-02    | FR-028                                         | P1    |
| POST   | /auth/password/forgot      | P                            | UC-02    | FR-021                                         | P1    |
| POST   | /auth/password/reset       | P (reset token)              | UC-02    | FR-021, FR-022                                 | P1    |
| POST   | /auth/password/change      | U                            | UC-02    | FR-023                                         | P1    |
| POST   | /auth/phone/change/request | U                            | UC-02    | FR-030                                         | P1    |
| POST   | /auth/phone/change/confirm | U                            | UC-02    | FR-030                                         | P1    |
| GET    | /auth/sessions             | U                            | UC-02    | FR-029                                         | P1    |
| DELETE | /auth/sessions/:id         | U                            | UC-02    | FR-029                                         | P1    |
| GET    | /auth/login-history        | U                            | UC-02    | FR-032                                         | P1    |
| POST   | /auth/mfa/totp/setup       | M, A, F, G, FA               | UC-02    | FR-033, FR-034                                 | P1    |
| POST   | /auth/mfa/totp/verify      | M, A, F, G, FA               | UC-02    | FR-033, FR-034                                 | P1    |
| POST   | /auth/mfa/totp/disable     | M (re-auth)                  | UC-02    | FR-034                                         | P1    |
| POST   | /auth/mfa/recovery         | P (mfaChallengeToken)        | UC-13    | FR-033                                         | P1    |
| POST   | /auth/mfa/recovery-codes   | U (staff, re-auth)           | UC-13    | FR-033                                         | P1    |

### 5.2.2 Users, profile, addresses, vehicles, privacy

| Method | Path                                 | Auth                        | Use case | FR                     | Phase |
| ------ | ------------------------------------ | --------------------------- | -------- | ---------------------- | ----- |
| GET    | /users/me                            | U                           | UC-02    | FR-038                 | P1    |
| PATCH  | /users/me                            | U                           | UC-02    | FR-038, FR-050, FR-051 | P1    |
| PUT    | /users/me/avatar                     | U (multipart or signed URL) | UC-02    | FR-039                 | P1    |
| DELETE | /users/me/avatar                     | U                           | UC-02    | FR-039                 | P1    |
| GET    | /users/me/consents                   | U                           | UC-12    | FR-251                 | P1    |
| GET    | /users/me/notification-preferences   | U                           | UC-12    | FR-055 to FR-057       | P1    |
| PUT    | /users/me/notification-preferences   | U                           | UC-12    | FR-055 to FR-057       | P1    |
| POST   | /users/me/deactivate                 | U                           | UC-16    | FR-044                 | P1    |
| POST   | /users/me/reactivate                 | U (sign-in cancels)         | UC-16    | FR-044                 | P1    |
| POST   | /users/me/data-requests              | U                           | UC-16    | FR-048, FR-262         | P1    |
| GET    | /users/me/data-requests/:id          | U                           | UC-16    | FR-262                 | P1    |
| POST   | /users/me/deletion-requests          | U                           | UC-16    | FR-045 to FR-047       | P1    |
| DELETE | /users/me/deletion-requests/current  | U                           | UC-16    | FR-045                 | P1    |
| GET    | /users/me/addresses                  | C                           | UC-06    | FR-040                 | P1    |
| POST   | /users/me/addresses                  | C                           | UC-06    | FR-040, FR-133         | P1    |
| PATCH  | /users/me/addresses/:id              | C                           | UC-06    | FR-040                 | P1    |
| DELETE | /users/me/addresses/:id              | C                           | UC-06    | FR-040                 | P1    |
| GET    | /users/me/vehicles                   | C                           | UC-05    | FR-041                 | P1    |
| POST   | /users/me/vehicles                   | C                           | UC-05    | FR-041, FR-042         | P1    |
| PATCH  | /users/me/vehicles/:id               | C                           | UC-05    | FR-041, FR-042         | P1    |
| POST   | /users/me/vehicles/:id/activate      | C                           | UC-05    | FR-041                 | P1    |
| DELETE | /users/me/vehicles/:id               | C                           | UC-05    | FR-041                 | P1    |
| GET    | /users/me/favourites                 | U                           | UC-05    | FR-114                 | P1    |
| PUT    | /users/me/favourites/:targetType/:id | U                           | UC-05    | FR-114                 | P1    |
| DELETE | /users/me/favourites/:targetType/:id | U                           | UC-05    | FR-114                 | P1    |
| GET    | /users/me/recent-searches            | U                           | UC-05    | FR-113                 | P1    |
| DELETE | /users/me/recent-searches            | U                           | UC-05    | FR-113                 | P1    |

### 5.2.3 Merchant onboarding, shop and staff

| Method | Path                                     | Auth              | Use case | FR                             | Phase |
| ------ | ---------------------------------------- | ----------------- | -------- | ------------------------------ | ----- |
| POST   | /shops                                   | U (role merchant) | UC-03    | FR-060, FR-061                 | P1    |
| GET    | /shops/me                                | M                 | UC-03    | FR-060, FR-061                 | P1    |
| PUT    | /shops/me/steps/:step                    | M                 | UC-03    | FR-061, FR-062, FR-065, FR-067 | P1    |
| POST   | /shops/me/submit                         | M                 | UC-03    | FR-070, FR-071, FR-253         | P1    |
| PATCH  | /shops/me                                | M                 | UC-03    | FR-078                         | P1    |
| POST   | /shops/me/documents                      | M                 | UC-03    | FR-064, FR-247                 | P1    |
| POST   | /shops/me/photos                         | M                 | UC-03    | FR-069                         | P1    |
| DELETE | /shops/me/photos/:id                     | M                 | UC-03    | FR-069                         | P1    |
| PUT    | /shops/me/hours                          | M                 | UC-03    | FR-067, FR-068                 | P1    |
| PUT    | /shops/me/availability                   | M                 | UC-04    | FR-075                         | P1    |
| GET    | /shops/me/staff                          | M (owner)         | UC-03    | FR-077                         | P1    |
| POST   | /shops/me/staff                          | M (owner)         | UC-03    | FR-077                         | P1    |
| DELETE | /shops/me/staff/:userId                  | M (owner)         | UC-03    | FR-077                         | P1    |
| GET    | /shops/me/payout-accounts                | M (owner)         | UC-09    | FR-080                         | P1    |
| POST   | /shops/me/payout-accounts                | M (owner)         | UC-09    | FR-080                         | P1    |
| PUT    | /shops/me/payout-accounts/:id            | M (owner, OTP)    | UC-09    | FR-080                         | P1    |
| GET    | /shops/me/dashboard                      | M                 | UC-04    | FR-100, FR-101                 | P1    |
| GET    | /shops/me/statements                     | M (owner)         | UC-15    | FR-103                         | P1    |
| GET    | /shops/me/statements/export              | M (owner)         | UC-15    | FR-103                         | P1    |
| POST   | /field/shops                             | FA                | UC-17    | FR-074                         | P1    |
| POST   | /field/shops/:id/stock-photos            | FA                | UC-17    | FR-074                         | P1    |
| GET    | /admin/shops                             | A                 | UC-03    | FR-072                         | P1    |
| GET    | /admin/shops/:id                         | A                 | UC-03    | FR-072, FR-247                 | P1    |
| POST   | /admin/shops/:id/approve                 | A                 | UC-03    | FR-072, FR-079                 | P1    |
| POST   | /admin/shops/:id/reject                  | A                 | UC-03    | FR-072, FR-073                 | P1    |
| POST   | /admin/shops/:id/request-info            | A                 | UC-03    | FR-072                         | P1    |
| POST   | /admin/shops/:id/suspend                 | A                 | UC-13    | FR-210                         | P1    |
| POST   | /admin/shops/:id/unsuspend               | A                 | UC-13    | FR-210                         | P1    |
| GET    | /admin/shop-change-requests              | A                 | UC-03    | FR-078                         | P1    |
| POST   | /admin/shop-change-requests/:id/decision | A                 | UC-03    | FR-078                         | P1    |

### 5.2.4 Catalog, listings and stock (merchant)

| Method | Path                                        | Auth                  | Use case | FR                       | Phase |
| ------ | ------------------------------------------- | --------------------- | -------- | ------------------------ | ----- |
| GET    | /shops/me/listings                          | M                     | UC-04    | FR-086, FR-091           | P1    |
| POST   | /shops/me/listings                          | M                     | UC-04    | FR-081 to FR-085         | P1    |
| GET    | /shops/me/listings/:id                      | M                     | UC-04    | FR-096                   | P1    |
| PATCH  | /shops/me/listings/:id                      | M                     | UC-04    | FR-081 to FR-083, FR-097 | P1    |
| POST   | /shops/me/listings/:id/publish              | M                     | UC-04    | FR-087                   | P1    |
| POST   | /shops/me/listings/:id/hide                 | M                     | UC-04    | FR-086                   | P1    |
| POST   | /shops/me/listings/:id/archive              | M                     | UC-04    | FR-086                   | P1    |
| POST   | /shops/me/listings/:id/restore              | M                     | UC-04    | FR-086                   | P1    |
| DELETE | /shops/me/listings/:id                      | M (only if no orders) | UC-04    | FR-086                   | P1    |
| POST   | /shops/me/listings/:id/stock-confirm        | M                     | UC-04    | FR-095                   | P1    |
| PATCH  | /shops/me/listings/:id/stock                | M                     | UC-04    | FR-092, FR-094           | P1    |
| POST   | /shops/me/listings/bulk-update              | M                     | UC-04    | FR-090                   | P1    |
| POST   | /shops/me/listings/import                   | M (returns job id)    | UC-04    | FR-088, FR-089           | P1    |
| GET    | /shops/me/listings/import/:jobId            | M                     | UC-04    | FR-088                   | P1    |
| GET    | /shops/me/listings/import/:jobId/errors.csv | M                     | UC-04    | FR-088                   | P1    |
| POST   | /shops/me/listings/:id/photos               | M                     | UC-04    | FR-081, FR-238           | P1    |
| DELETE | /shops/me/listings/:id/photos/:photoId      | M                     | UC-04    | FR-246                   | P1    |
| POST   | /shops/me/special-offers                    | M                     | UC-04    | FR-102                   | P1    |
| GET    | /shops/me/listings/:id/history              | M                     | UC-04    | FR-096                   | P1    |
| POST   | /catalog/part-proposals                     | M                     | UC-04    | FR-084                   | P1    |
| GET    | /admin/moderation                           | A                     | UC-13    | FR-232                   | P1    |
| POST   | /admin/moderation/parts/:id/approve         | A                     | UC-13    | FR-084                   | P1    |
| POST   | /admin/moderation/parts/:id/reject          | A                     | UC-13    | FR-084                   | P1    |
| POST   | /admin/listings/:id/suspend                 | A                     | UC-13    | FR-099                   | P1    |
| POST   | /admin/listings/:id/restore                 | A                     | UC-13    | FR-099                   | P1    |
| POST   | /admin/fitment/imports                      | A                     | UC-13    | FR-122                   | P1    |
| GET    | /admin/fitment/versions                     | A                     | UC-13    | FR-122                   | P1    |

### 5.2.5 Public search and catalog

| Method | Path                     | Auth | Use case | FR                       | Phase |
| ------ | ------------------------ | ---- | -------- | ------------------------ | ----- |
| GET    | /home                    | P    | UC-05    | FR-106                   | P1    |
| GET    | /search                  | P    | UC-05    | FR-104 to FR-110, FR-123 | P1    |
| GET    | /search/suggestions      | P    | UC-05    | FR-113                   | P1    |
| GET    | /catalog/categories      | P    | UC-05    | FR-106                   | P1    |
| GET    | /catalog/vehicles/makes  | P    | UC-05    | FR-107                   | P1    |
| GET    | /catalog/vehicles/models | P    | UC-05    | FR-107                   | P1    |
| GET    | /parts/:partId           | P    | UC-05    | FR-117                   | P1    |
| GET    | /parts/:partId/listings  | P    | UC-05    | FR-111                   | P1    |
| GET    | /listings/:id            | P    | UC-05    | FR-117, FR-118           | P1    |
| GET    | /shops/:id               | P    | UC-05    | FR-058, FR-194           | P1    |
| GET    | /shops/:id/listings      | P    | UC-05    | FR-123                   | P1    |
| GET    | /shops/:id/reviews       | P    | UC-11    | FR-192, FR-194, FR-195   | P1    |
| POST   | /search-requests         | U    | UC-05    | FR-116                   | P1    |

### 5.2.6 Cart, checkout and customer orders

| Method | Path                      | Auth                | Use case | FR                             | Phase |
| ------ | ------------------------- | ------------------- | -------- | ------------------------------ | ----- |
| GET    | /cart                     | C                   | UC-06    | FR-126, FR-127                 | P1    |
| PUT    | /cart/items/:listingId    | C                   | UC-06    | FR-124, FR-125                 | P1    |
| DELETE | /cart/items/:listingId    | C                   | UC-06    | FR-126                         | P1    |
| DELETE | /cart                     | C                   | UC-06    | FR-126                         | P1    |
| POST   | /cart/replace-shop        | C                   | UC-06    | FR-125                         | P1    |
| POST   | /checkout/quote           | C                   | UC-06    | FR-127, FR-128, FR-129, FR-134 | P1    |
| POST   | /orders                   | C (Idempotency-Key) | UC-06    | FR-136, FR-137                 | P1    |
| GET    | /orders                   | C                   | UC-06    | FR-141, FR-154                 | P1    |
| GET    | /orders/:id               | C                   | UC-06    | FR-154, FR-155                 | P1    |
| POST   | /orders/:id/cancel        | C                   | UC-06    | FR-138, FR-139                 | P1    |
| POST   | /orders/:id/reorder       | C                   | UC-06    | FR-145                         | P1    |
| GET    | /orders/:id/receipt       | C                   | UC-09    | FR-140                         | P1    |
| GET    | /orders/:id/receipt.pdf   | C                   | UC-09    | FR-140                         | P1    |
| GET    | /payments/:id             | C                   | UC-06    | FR-135                         | P1    |
| POST   | /payments/:id/recheck     | C                   | UC-06    | FR-135                         | P1    |
| GET    | /transactions             | C                   | UC-09    | FR-141                         | P1    |
| POST   | /promo-codes/validate     | C                   | UC-06    | FR-146                         | P1    |
| POST   | /orders/:id/rate-merchant | C                   | UC-11    | FR-192, FR-193                 | P1    |
| POST   | /orders/:id/rate-rider    | C                   | UC-11    | FR-192, FR-193                 | P1    |
| PATCH  | /reviews/:id              | C                   | UC-11    | FR-192                         | P1    |
| POST   | /reports                  | U                   | UC-11    | FR-197                         | P1    |

### 5.2.7 Merchant orders

| Method | Path                               | Auth       | Use case | FR             | Phase |
| ------ | ---------------------------------- | ---------- | -------- | -------------- | ----- |
| GET    | /shop-orders                       | M          | UC-07    | FR-154         | P1    |
| GET    | /shop-orders/:id                   | M          | UC-07    | FR-148, FR-156 | P1    |
| POST   | /shop-orders/:id/accept            | M          | UC-07    | FR-149, FR-152 | P1    |
| POST   | /shop-orders/:id/reject            | M (reason) | UC-07    | FR-149         | P1    |
| POST   | /shop-orders/:id/handed-over       | M          | UC-08    | FR-153         | P1    |
| POST   | /shop-orders/:id/verify-rider-code | M          | UC-08    | FR-153         | P1    |
| GET    | /shop-orders/:id/slip              | M          | UC-07    | FR-158         | P1    |
| POST   | /shop-returns/:id/respond          | M          | UC-10    | FR-185         | P1    |
| POST   | /shop-reviews/:id/reply            | M          | UC-11    | FR-195         | P1    |

### 5.2.8 Rider

| Method | Path                          | Auth                       | Use case | FR             | Phase |
| ------ | ----------------------------- | -------------------------- | -------- | -------------- | ----- |
| GET    | /rider/me                     | R                          | UC-08    | FR-160         | P1    |
| POST   | /rider/availability           | R                          | UC-08    | FR-161         | P1    |
| GET    | /rider/offers                 | R                          | UC-08    | FR-162         | P1    |
| POST   | /rider/offers/:id/accept      | R                          | UC-08    | FR-162, FR-163 | P1    |
| POST   | /rider/offers/:id/decline     | R                          | UC-08    | FR-162         | P1    |
| GET    | /rider/jobs/current           | R                          | UC-08    | FR-164         | P1    |
| POST   | /rider/jobs/:id/status        | R                          | UC-08    | FR-165, FR-166 | P1    |
| POST   | /rider/jobs/:id/delivery-code | R                          | UC-08    | FR-167         | P1    |
| POST   | /rider/jobs/:id/unreachable   | R                          | UC-08    | FR-168         | P1    |
| POST   | /rider/jobs/:id/cash          | R                          | UC-09    | FR-169         | P1    |
| POST   | /rider/jobs/:id/issues        | R (photo optional)         | UC-08    | FR-180, FR-181 | P1    |
| POST   | /rider/location               | R                          | UC-08    | FR-173, NFR-36 | P1    |
| POST   | /rider/sync                   | R (batch of queued events) | UC-08    | FR-182         | P1    |
| GET    | /rider/earnings               | R                          | UC-09    | FR-170         | P1    |
| GET    | /rider/cash                   | R                          | UC-09    | FR-170, FR-171 | P1    |

### 5.2.9 Dispatch and operations

| Method | Path                                     | Auth                  | Use case | FR             | Phase |
| ------ | ---------------------------------------- | --------------------- | -------- | -------------- | ----- |
| GET    | /ops/dispatch/board                      | A (admin_ops role)    | UC-08    | FR-174         | P1    |
| POST   | /ops/orders/:id/assign-rider             | A (admin_ops)         | UC-08    | FR-174         | P1    |
| POST   | /ops/orders/:id/reassign-rider           | A (admin_ops)         | UC-08    | FR-174, FR-176 | P1    |
| POST   | /ops/deliveries/:id/unreachable-decision | A (admin_ops)         | UC-08    | FR-168         | P1    |
| POST   | /ops/deliveries/:id/unlock-code          | A (admin_ops)         | UC-08    | FR-167         | P1    |
| POST   | /ops/orders/:id/override-status          | A (admin_ops, reason) | UC-08    | FR-155, FR-166 | P1    |
| POST   | /ops/orders/:id/delivery-photo-exception | A (admin_ops)         | UC-08    | FR-181         | P1    |
| GET    | /admin/riders                            | A                     | UC-13    | FR-211         | P1    |
| POST   | /admin/riders                            | A                     | UC-13    | FR-160         | P1    |
| POST   | /admin/riders/:id/approve                | A                     | UC-13    | FR-160, FR-211 | P1    |
| POST   | /admin/riders/:id/suspend                | A                     | UC-13    | FR-160, FR-199 | P1    |

### 5.2.10 Returns, disputes and reviews (admin side)

| Method | Path                         | Auth                       | Use case | FR             | Phase |
| ------ | ---------------------------- | -------------------------- | -------- | -------------- | ----- |
| POST   | /orders/:id/returns          | C (Idempotency-Key)        | UC-10    | FR-183, FR-184 | P1    |
| GET    | /returns/:id                 | C, M, A                    | UC-10    | FR-186         | P1    |
| POST   | /returns/:id/evidence        | C, M                       | UC-10    | FR-183, FR-185 | P1    |
| POST   | /returns/:id/dispute         | C, M                       | UC-10    | FR-190         | P1    |
| GET    | /admin/returns               | A                          | UC-10    | FR-213         | P1    |
| POST   | /admin/returns/:id/decision  | A                          | UC-10    | FR-186, FR-188 | P1    |
| POST   | /admin/disputes/:id/decision | A (second decision, final) | UC-10    | FR-190         | P1    |
| POST   | /admin/reviews/:id/hide      | A                          | UC-11    | FR-195         | P1    |
| POST   | /admin/reviews/:id/approve   | A                          | UC-11    | FR-196         | P1    |
| GET    | /admin/reports               | A                          | UC-11    | FR-197         | P1    |
| POST   | /admin/reports/:id/action    | A                          | UC-11    | FR-197, FR-199 | P1    |

### 5.2.11 Notifications and web push

| Method | Path                    | Auth           | Use case | FR     | Phase |
| ------ | ----------------------- | -------------- | -------- | ------ | ----- |
| GET    | /notifications          | U              | UC-12    | FR-201 | P1    |
| POST   | /notifications/:id/read | U              | UC-12    | FR-201 | P1    |
| POST   | /notifications/read-all | U              | UC-12    | FR-201 | P1    |
| DELETE | /notifications/:id      | U              | UC-12    | FR-201 | P1    |

### 5.2.12 Finance

| Method | Path                                  | Auth                            | Use case | FR             | Phase |
| ------ | ------------------------------------- | ------------------------------- | -------- | -------------- | ----- |
| GET    | /finance/cash-reconciliation          | F                               | UC-15    | FR-172, FR-225 | P1    |
| POST   | /finance/cash-deposits                | F                               | UC-15    | FR-172         | P1    |
| GET    | /finance/payout-batches               | F                               | UC-15    | FR-226         | P1    |
| POST   | /finance/payout-batches               | F                               | UC-15    | FR-226         | P1    |
| POST   | /finance/payout-batches/:id/approve   | F (second approver above limit) | UC-15    | FR-228         | P1    |
| POST   | /finance/payout-batches/:id/export    | F                               | UC-15    | FR-226         | P1    |
| POST   | /finance/payout-batches/:id/mark-paid | F                               | UC-15    | FR-226         | P1    |
| GET    | /finance/exceptions                   | F                               | UC-15    | FR-144         | P1    |
| POST   | /finance/refunds                      | F or A                          | UC-15    | FR-188, FR-228 | P1    |
| POST   | /finance/refunds/:id/approve          | F (four-eyes)                   | UC-15    | FR-228         | P1    |
| GET    | /finance/monthly-commission           | F                               | UC-15    | FR-227         | P1    |
| GET    | /finance/ledger                       | F                               | UC-15    | NFR-14         | P1    |

### 5.2.13 Admin, configuration and go/no-go

| Method | Path                               | Auth                                    | Use case | FR             | Phase |
| ------ | ---------------------------------- | --------------------------------------- | -------- | -------------- | ----- |
| GET    | /admin/overview                    | A                                       | UC-13    | FR-209         | P1    |
| GET    | /admin/users                       | A                                       | UC-13    | FR-210         | P1    |
| GET    | /admin/users/:id                   | A                                       | UC-13    | FR-210         | P1    |
| POST   | /admin/users/:id/suspend           | A (reason)                              | UC-13    | FR-199, FR-210 | P1    |
| POST   | /admin/users/:id/ban               | A (reason)                              | UC-13    | FR-199         | P1    |
| POST   | /admin/users/:id/unlock            | A (reason)                              | UC-13    | FR-026         | P1    |
| POST   | /admin/users/:id/reactivate        | A (reason)                              | UC-13    | FR-036         | P1    |
| POST   | /admin/users/:id/resend-otp        | A (reason)                              | UC-13    | NFR-70         | P1    |
| POST   | /admin/users/:id/reset-sessions    | A (reason)                              | UC-13    | NFR-70         | P1    |
| POST   | /admin/users/:id/merge             | A (Super admin)                         | UC-13    | FR-049         | P1    |
| GET    | /admin/orders                      | A                                       | UC-13    | FR-212         | P1    |
| POST   | /admin/orders/:id/cancel           | A (reason)                              | UC-13    | FR-212         | P1    |
| POST   | /admin/orders/:id/refund           | A (reason, four-eyes above limit)       | UC-13    | FR-212, FR-228 | P1    |
| GET    | /admin/config                      | A                                       | UC-13    | FR-214         | P1    |
| POST   | /admin/config/:key/versions        | A (Super admin for fees and commission) | UC-13    | FR-214, FR-215 | P1    |
| GET    | /admin/zones                       | A                                       | UC-13    | FR-233         | P1    |
| POST   | /admin/zones                       | A                                       | UC-13    | FR-233         | P1    |
| PATCH  | /admin/zones/:id                   | A                                       | UC-13    | FR-233, FR-215 | P1    |
| POST   | /admin/zones/fee-preview           | A                                       | UC-13    | FR-233         | P1    |
| GET    | /admin/feature-flags               | A                                       | UC-13    | FR-231         | P1    |
| PUT    | /admin/feature-flags/:key          | A (Super admin)                         | UC-13    | FR-231         | P1    |
| POST   | /admin/announcements               | A                                       | UC-13    | FR-230         | P1    |
| GET    | /admin/reports/:name               | A, F                                    | UC-13    | FR-216         | P1    |
| GET    | /admin/reports/:name.csv           | A, F                                    | UC-13    | FR-216         | P1    |
| GET    | /admin/audit-log                   | A (read), Super admin (export)          | UC-13    | FR-217, FR-218 | P1    |
| GET    | /admin/sms-deliveries              | A                                       | UC-13    | FR-206         | P1    |
| GET    | /admin/go-no-go                    | A                                       | UC-13    | FR-235         | P1    |
| POST   | /admin/surveys/responses           | U (in-app)                              | UC-13    | FR-236         | P1    |
| GET    | /admin/jobs/dead-letters           | A                                       | UC-13    | NFR-10         | P1    |
| POST   | /admin/jobs/dead-letters/:id/retry | A                                       | UC-13    | NFR-10         | P1    |

### 5.2.14 Call center (assisted orders)

| Method | Path                    | Auth                 | Use case | FR             | Phase |
| ------ | ----------------------- | -------------------- | -------- | -------------- | ----- |
| GET    | /agent/customers/search | G                    | UC-14    | FR-219, FR-223 | P1    |
| POST   | /agent/customers        | G (consent recorded) | UC-14    | FR-221         | P1    |
| POST   | /agent/orders           | G (Idempotency-Key)  | UC-14    | FR-220         | P1    |
| GET    | /agent/catalog/search   | G                    | UC-14    | FR-220, FR-223 | P1    |
| GET    | /agent/quick-replies    | G                    | UC-14    | FR-224         | P1    |
| POST   | /agent/calls            | G                    | UC-14    | FR-222         | P1    |
| GET    | /agent/calls            | G                    | UC-14    | FR-222         | P1    |

### 5.2.15 Webhooks, health and system

| Method | Path                   | Auth                        | Use case | FR             | Phase |
| ------ | ---------------------- | --------------------------- | -------- | -------------- | ----- |
| POST   | /webhooks/telebirr     | W (signature, replay check) | UC-06    | FR-135, NFR-26 | P1    |
| POST   | /webhooks/sms-delivery | W (provider signature)      | UC-12    | FR-206         | P1    |
| GET    | /health                | P                           | —        | checklist 2.4  | P1    |
| GET    | /ready                 | P                           | —        | checklist 2.4  | P1    |
| GET    | /version               | P                           | —        | NFR-66         | P1    |

### 5.2.17 Added in v1.1 (cross-check, doc 10)

These endpoints were missing for P1 requirements.

| Method | Path                                 | Auth                                                | Use case | FR                                                                                                 | Phase |
| ------ | ------------------------------------ | --------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------- | ----- |
| POST   | /uploads                             | U (Idempotency-Key)                                 | UC-04    | FR-238, FR-242                                                                                     | P1    |
| POST   | /uploads/:id/complete                | U (owner)                                           | UC-04    | FR-239, FR-242, FR-245                                                                             | P1    |
| GET    | /uploads/:id                         | U (owner)                                           | UC-04    | FR-242                                                                                             | P1    |
| DELETE | /uploads/:id                         | U (owner)                                           | UC-04    | FR-246                                                                                             | P1    |
| GET    | /files/:id/link                      | U (owner) or A                                      | UC-03    | FR-247 (15-minute signed URL for private files)                                                    | P1    |
| GET    | /app-config                          | P                                                   | UC-13    | FR-230, FR-231, FR-286, NFR-66                                                                     | P1    |
| GET    | /legal/documents                     | P                                                   | UC-01    | FR-258                                                                                             | P1    |
| GET    | /legal/documents/:kind               | P                                                   | UC-01    | FR-250, FR-258                                                                                     | P1    |
| POST   | /users/me/consents                   | U                                                   | UC-01    | FR-252 (re-accept), FR-254 (marketing, location, analytics)                                        | P1    |
| DELETE | /users/me/consents/:type             | U                                                   | UC-12    | FR-254, SRS 4.3 withdrawal                                                                         | P1    |
| POST   | /users/me/email                      | U                                                   | UC-02    | FR-031                                                                                             | P1    |
| POST   | /users/me/email/verify               | P (email token)                                     | UC-02    | FR-031                                                                                             | P1    |
| DELETE | /users/me/email                      | U                                                   | UC-02    | FR-031                                                                                             | P1    |
| GET    | /users/me/blocks                     | U                                                   | UC-11    | FR-057                                                                                             | P1    |
| PUT    | /users/me/blocks/:userId             | U                                                   | UC-11    | FR-057                                                                                             | P1    |
| DELETE | /users/me/blocks/:userId             | U                                                   | UC-11    | FR-057                                                                                             | P1    |
| GET    | /users/me/recently-viewed            | U                                                   | UC-05    | FR-114                                                                                             | P1    |
| GET    | /users/me/data-requests/:id/download | U (owner)                                           | UC-16    | FR-048                                                                                             | P1    |
| GET    | /users/me/reports                    | U                                                   | UC-11    | FR-197                                                                                             | P1    |
| GET    | /catalog/vin/:vin                    | P                                                   | UC-05    | FR-112                                                                                             | P1    |
| GET    | /share/listings/:id                  | P                                                   | UC-05    | FR-284 (data for the share page)                                                                   | P1    |
| GET    | /share/shops/:id                     | P                                                   | UC-05    | FR-284                                                                                             | P1    |
| POST   | /payments/:id/start                  | C (owner)                                           | UC-06    | FR-135, D-36                                                                                       | P1    |
| GET    | /orders/:id/delivery-code            | C (buyer only)                                      | UC-08    | FR-288                                                                                             | P1    |
| POST   | /orders/:id/delivery-code/reissue    | C (buyer only)                                      | UC-08    | FR-288                                                                                             | P1    |
| GET    | /orders/:id/pickup-code              | C (buyer only)                                      | UC-06    | FR-287                                                                                             | P1    |
| GET    | /returns                             | C                                                   | UC-10    | FR-183                                                                                             | P1    |
| GET    | /shops/me/listings/export            | M                                                   | UC-04    | FR-091                                                                                             | P1    |
| GET    | /shop-orders/export                  | M                                                   | UC-04    | FR-091                                                                                             | P1    |
| POST   | /shop-orders/:id/ready-for-pickup    | M                                                   | UC-06    | FR-287                                                                                             | P1    |
| POST   | /shop-orders/:id/pickup-complete     | M (customer's code; for COD also `collectedSantim`) | UC-06    | FR-287, FR-169                                                                                     | P1    |
| POST   | /shop-orders/:id/rate-customer       | M                                                   | UC-11    | FR-192                                                                                             | P1    |
| POST   | /shop-returns/:id/received           | M                                                   | UC-10    | FR-187                                                                                             | P1    |
| GET    | /shops/me/special-offers             | M                                                   | UC-04    | FR-102                                                                                             | P1    |
| GET    | /admin/special-offers                | A                                                   | UC-13    | FR-102                                                                                             | P1    |
| POST   | /admin/special-offers/:id/decision   | A                                                   | UC-13    | FR-102                                                                                             | P1    |
| POST   | /rider/agreement                     | R                                                   | UC-08    | FR-253                                                                                             | P1    |
| GET    | /notifications/unread-count          | U                                                   | UC-12    | FR-208                                                                                             | P1    |
| POST   | /analytics/events                    | U or P (consent required)                           | UC-13    | FR-237                                                                                             | P1    |
| POST   | /surveys/responses                   | U                                                   | UC-13    | FR-236 (replaces `/admin/surveys/responses`, which was under the admin path but open to all users) | P1    |
| POST   | /admin/users/:id/warn                | A (reason)                                          | UC-13    | FR-199                                                                                             | P1    |
| POST   | /admin/users/:id/unsuspend           | A (reason)                                          | UC-13    | FR-210                                                                                             | P1    |
| POST   | /admin/users/:id/freeze              | A (reason)                                          | UC-02    | FR-289                                                                                             | P1    |
| GET    | /admin/data-requests                 | A                                                   | UC-16    | FR-262                                                                                             | P1    |
| GET    | /admin/categories                    | A                                                   | UC-13    | FR-214                                                                                             | P1    |
| POST   | /admin/categories                    | A                                                   | UC-13    | FR-214                                                                                             | P1    |
| PATCH  | /admin/categories/:id                | A                                                   | UC-13    | FR-184, FR-214                                                                                     | P1    |
| GET    | /admin/policies                      | A                                                   | UC-13    | FR-251, FR-252                                                                                     | P1    |
| POST   | /admin/policies                      | Super admin                                         | UC-13    | FR-252 (publish a new version)                                                                     | P1    |
| POST   | /ops/orders/:id/unlock-pickup-code   | A (admin_ops) or G                                  | UC-06    | FR-287                                                                                             | P1    |

Removed: `POST /admin/surveys/responses` (moved to `/surveys/responses`).

### 5.2.18 Added in v1.3 (web app only, admin designs, doc 6 screens)

Found while mapping every web screen (doc 6, 6.18) and the admin designs to this doc.

| Method | Path | Auth | Use case | FR | Phase |
| ------ | ---- | ---- | -------- | -- | ----- |
| POST | /users/me/push-subscriptions | U | UC-12 | FR-294 | P1 |
| DELETE | /users/me/push-subscriptions/:id | U | UC-12 | FR-294 | P1 |
| GET | /admin/buyers | A | UC-13 | FR-295 | P1 |
| GET | /admin/staff | A | UC-13 | FR-218 | P1 |
| POST | /admin/staff/invitations | A (Super admin for admin, finance and super admin roles) | UC-13 | FR-218 | P1 |
| POST | /admin/staff/:userId/revoke | A (reason) | UC-13 | FR-218 | P1 |
| GET | /finance/summary | F | UC-15 | FR-225, FR-226 | P1 |
| GET | /finance/payout-batches/:id | F | UC-15 | FR-226, FR-291 | P1 |
| GET | /admin/disputes | A | UC-10 | FR-189, FR-213 | P1 |
| GET | /admin/announcements | A | UC-13 | FR-230 | P1 |
| POST | /admin/sms-deliveries/:id/resend | A (reason) | UC-12 | FR-206, NFR-70 | P1 |
| GET | /admin/analytics/:reportType | A, F | UC-13, UC-15 | FR-216, FR-235 | P1 |
| GET | /admin/fitment | A | UC-13 | FR-122 | P1 |
| POST | /admin/fitment | A | UC-13 | FR-122 | P1 |
| PATCH | /admin/fitment/:id | A | UC-13 | FR-122 | P1 |
| GET | /shops/me/payouts | M (owner) | UC-09 | FR-227, FR-291 | P1 |
| GET | /shop-returns | M | UC-10 | FR-187 | P1 |
| GET | /ops/orders/:id/rider-candidates | A (admin_ops) | UC-08 | FR-174 | P1 |
| GET | /admin/reviews | A | UC-11 | FR-197 | P1 |
| GET | /finance/refunds | F | UC-15 | FR-189, FR-228 | P1 |
| GET | /field/shops | FA (own drafts only) | UC-17 | FR-074 | P1 |

Rules:

- **Push subscriptions:** body `{ endpoint, keys: { p256dh, auth }, userAgentLabel }`. Same endpoint again: 200 with the existing id (idempotent). The public VAPID key comes from `GET /app-config` (`webPushPublicKey`). Sign-out of a session revokes its subscriptions.
- **`GET /users/me` (existing path, shape now fixed):** `{ id, fullName, phoneMasked, roles: Role[], status, language, buyerType?, shop?: { id, name, status, staffRole }, mfaEnabled, mfaRequired }`. `roles` lists every active `RoleAssignment` (a user can hold more than one). Never tokens. The web app picks the home screen and the allowed routes from `roles` (doc 6, 6.15); the server still checks every request.
- **`/admin/buyers`:** filters `buyerType` (`garage`, `vehicle_owner`), `status`, `q` (name or phone); cursor list. Phones are masked (`phoneMasked`). Order counts come from the server.
- **`/admin/staff/invitations`:** body `{ fullName, phone, role }`, role one of `admin_ops`, `call_center`, `field_agent`, `finance`, `super_admin`. Sends an SMS invite link (single use, 48 hours). The invited person sets a password and TOTP on first sign-in (FR-033). Audit-logged.
- **`/admin/analytics/:reportType`:** `reportType` one of `orders`, `gmv`, `commission`, `payouts`, `cash`, `merchants`, `riders`, `ratings`, `pilot_goals`; `from`, `to`; `format=csv` returns a CSV file. (Named `analytics` so it does not clash with `/admin/reports`, which is abuse reports.)
- **`/ops/orders/:id/rider-candidates`:** online riders in the zone with `distanceKm`, `activeJobs`, `rating`, `cashHeldSantim`. Sorted by distance for display only. Ops choose; there is no automatic choice (D-43).
- **`GET /admin/riders`** (existing) also returns `availability`, `rating` and `cashHeldSantim` per rider, for the Riders page.
- **`/finance/summary`:** `dueToMerchantsSantim`, `shopsPending`, `cashWithRidersSantim`, `ridersToSettle`, `telebirrSettled7dSantim`, `reconciled` (boolean).

## 5.3 Endpoint detail (key endpoints)

Full detail is given for the endpoints with money, security, state or many edge cases. Other endpoints follow the same pattern and are checked against the table above.

### POST /auth/otp/request

**Purpose:** Send a 6-digit OTP by SMS for registration, login, reset or phone change.
**Auth:** Public.
**Linked:** UC-01, UC-02. FR-001 to FR-006. SC-06.

Request:

```json
{
  "phone": "0912345678",
  "purpose": "register",
  "deviceId": "7c1f…uuid"
}
```

Optional field `channel`: `sms` (default) or `voice` (SC-06, only after the 60 s resend timer).

Rules:

- `phone` is normalised to E.164 (`+251912345678`). Other formats: 400 `INVALID_PHONE`.
- If the number is locked for OTP (5 wrong codes on any request in 15 minutes, FR-007): 423 `OTP_LOCKED` with `Retry-After`. A new request does not reset the lock.
- `purpose` is one of `register`, `login`, `reset_password`, `change_phone`, `link_account`, `staff_consent`, `payout_change` (same list as doc 4, `OtpRequest.purpose`).
- Limits (FR-006): 5 sends per phone per hour and 10 per device per day. Over the limit: 429 `OTP_SEND_LIMIT` with `Retry-After`.
- Response is the same for a known and an unknown number when `purpose = login` or `reset_password`. This stops number guessing. For `register`, a known number gets 409 `PHONE_ALREADY_REGISTERED` with the Sign In and Forgot password options (FR-012, a decision in SRS language; see D-10 below).

Response 202:

```json
{
  "statusCode": 202,
  "success": true,
  "message": "Code sent",
  "data": {
    "otpRequestId": "uuid",
    "expiresInSeconds": 300,
    "resendInSeconds": 60
  }
}
```

Errors: 400 `INVALID_PHONE`; 409 `PHONE_ALREADY_REGISTERED` (register only); 429 `OTP_SEND_LIMIT`; 503 `SMS_UNAVAILABLE` (both providers down, NFR-08). The code is never in the response or in any log.

### POST /auth/otp/verify

Request: `{ "otpRequestId": "uuid", "code": "123456" }`.

Rules:

- Compares the HMAC hash (constant-time compare).
- Wrong code: adds 1 to the **phone's** wrong count (`OtpLock`), not only this request's. At 5 within 15 minutes: the number is locked for 15 minutes for both sending and verifying (FR-007). Asking for a new code does not reset it.
- Expired (5 minutes): 410 `OTP_EXPIRED`. Used: 410 `OTP_USED`. Each has its own message and offers Resend (FR-008).
- Success returns a short-lived `verificationToken` (5 minutes, single use), bound to the OTP's **purpose and phone**. Each endpoint below checks both; a token with the wrong purpose gets 401 `VERIFICATION_EXPIRED`. It is used by `/auth/register`, `/auth/login/otp`, `/auth/password/reset`, `/auth/phone/change/confirm`, `/shops/me/payout-accounts` (purpose `payout_change`) and `/field/shops` (purpose `staff_consent`).
- Wrong code: 401 `INVALID_CODE` with attempts left in `details`. The fifth wrong code returns 423 `OTP_LOCKED`.

Response 200: `{ "data": { "verificationToken": "…", "expiresInSeconds": 300 } }`.

### POST /auth/register

Request:

```json
{
  "verificationToken": "…",
  "fullName": "Abebe Kebede",
  "role": "customer",
  "password": "••••••••",
  "consents": [
    { "policyKind": "terms_customer", "policyVersion": "2026.12.1", "accepted": true },
    { "policyKind": "privacy", "policyVersion": "2026.12.1", "accepted": true }
  ],
  "over18Confirmed": true
}
```

Rules:

- `role` is `customer` or `merchant_owner` (FR-003). Other roles: 400 `ROLE_NOT_ALLOWED` (only Admin can create them).
- Password rules FR-010: 8+ characters, one letter, one digit, not in the 1,000 common list. Error: 400 `WEAK_PASSWORD` with `details` naming the rule.
- Every consent must be `accepted: true` with the current version. Missing or old version: 400 `CONSENT_REQUIRED` (FR-250, FR-252).
- Writes `User`, `UserCredential`, `RoleAssignment`, `Consent` rows, and the first `Session`, in one transaction (checklist 1.2).
- Response 201 with `{ "user": { id, fullName, phoneMasked, role, status } }` and tokens per 5.1.1. Never returns the password hash.

Errors: 400 validation (field names in `details`); 401 `VERIFICATION_EXPIRED`; 409 `PHONE_ALREADY_REGISTERED` (race with a second registration, DB unique constraint).

### POST /auth/login/password

Request: `{ "phone": "+251912345678", "password": "••••••••", "rememberMe": true, "captchaToken": "…optional" }`.

Rules:

- Same error for unknown number and wrong password: 401 `INVALID_CREDENTIALS` (checklist 2.2, no account enumeration).
- After 3 failures from one device or IP: `captchaToken` required, else 428 `CAPTCHA_REQUIRED` (FR-025).
- After 5 failures in 15 minutes for one account: 423 `ACCOUNT_LOCKED` with `lockedUntil` (FR-024). SMS to owner.
- Suspended or banned account: 403 `ACCOUNT_SUSPENDED` with reason and support contact (FR-036).
- Staff roles without MFA: response includes `mfaRequired: true` and a short `mfaChallengeToken`. Full session only after `/auth/mfa/totp/verify`.
- Remember me true: session 30 days. False: 24 hours of inactivity (FR-020).

### POST /auth/refresh

Request: no body. The refresh token comes only from its httpOnly cookie (path `/api/v1/auth`).

Rules:

- Old refresh token is marked used. A new pair is issued in the same family (NFR-19).
- If a used token is presented again: revoke the whole family, return 401 `SESSION_REUSED`, and write an AuditLog and a security notification.
- Expired or revoked: 401 `SESSION_EXPIRED`.
- Retry grace (D-46): if the same old token comes back from the **same session** within 30 seconds of its rotation (for example, the reply was lost on 3G and the app retried), the server returns the same new pair once instead of treating it as theft.
- Any older token of the family (two or more rotations ago), or a repeat outside the grace, revokes the whole family (doc 4 `RefreshTokenUse`).
- Concurrency: two parallel requests with the same token from different sessions or outside the grace: one succeeds, the other is reuse (doc 8, F-09). Covered by tests in doc 9.

### POST /auth/password/reset

Request: `{ "verificationToken": "…", "newPassword": "…" }`.

Rules: The token is single use (SC-11). Success revokes all sessions (`revokeReason: password_reset`) and sends the SMS notice (FR-022). Second use: 410 `VERIFICATION_USED`.

### POST /orders

**Purpose:** Create an order from the current cart. This is the most important write in the system.
**Auth:** Customer.
**Headers:** `Idempotency-Key` (required). `X-Request-Id`.
**Linked:** UC-06. FR-124 to FR-139. SC-23, SC-25, SC-27.

Request:

```json
{
  "cartVersion": 7,
  "fulfilment": "delivery",
  "addressId": "uuid",
  "paymentMethod": "telebirr",
  "quoteId": "uuid"
}
```

Rules (all in one database transaction unless noted):

1. Lock the cart row. If `cartVersion` differs: 409 `CART_CHANGED` with the new cart. The customer confirms again (SC-19).
2. Re-check each listing: status live, shop open and verified, quantity ≤ available (`quantity − reservedQuantity`). Failure: 422 `INSUFFICIENT_STOCK` or 409 `ITEM_UNAVAILABLE` with the item id.
3. Recompute prices, promo and fees on the server (FR-083, FR-128, FR-129, FR-146). Ignore any amount from the client. Copy the commission rate and config version ids onto the order (doc 4, `commissionBpsSnapshot`, `configSnapshot`).
4. Check delivery zone for the address (FR-131). Outside: 422 `ADDRESS_OUTSIDE_ZONE` and pickup offered.
5. COD: check COD limit for the customer's history (FR-134). Over: 422 `COD_LIMIT_EXCEEDED`.
6. Create `Order` (status `awaiting_payment` for Telebirr, `placed` for COD), `OrderItem` rows (copied snapshots), and `Payment` (`pending`). Stock is reserved at creation for both methods, so two buyers cannot pay for the same last unit (decision D-5). Reserved stock is released on payment failure, payment timeout, or cancellation.
7. Store the key in `IdempotencyKey`. A repeated request with the same key returns the same order (201 again, `Idempotent-Replayed: true` header).
8. Commit.
9. After commit: COD — enqueue the merchant notification. Telebirr — call the provider to start the payment, with a 10 s timeout (D-36). Success: save `providerRef` and return `checkoutUrl`. Failure or timeout: still return 201 with `payment.checkoutUrl: null` and `payment.startError: "PAYMENT_PROVIDER_UNAVAILABLE"`. The app offers "Try again" (`POST /payments/:id/start`) or "Pay on delivery" if COD is allowed. The payment-expiry job cancels the order and releases stock if it is never paid (SC-25).

Response 201:

```json
{
  "statusCode": 201,
  "success": true,
  "message": "Order successfully created",
  "data": {
    "order": {
      "id": "uuid",
      "orderNumber": "MG-261228-0001",
      "status": "awaiting_payment",
      "itemsSubtotalSantim": 294120,
      "discountSantim": 58824,
      "deliveryFeeSantim": 5000,
      "grandTotalSantim": 240296,
      "paymentMethod": "telebirr"
    },
    "payment": {
      "id": "uuid",
      "status": "pending",
      "checkoutUrl": "https://…"
    }
  }
}
```

Errors: 400 validation; 409 `CART_CHANGED`, `ITEM_UNAVAILABLE`, `SHOP_CLOSED`; 422 `INSUFFICIENT_STOCK`, `ADDRESS_OUTSIDE_ZONE`, `COD_LIMIT_EXCEEDED`, `QUOTE_EXPIRED`, `IDEMPOTENCY_KEY_REUSED`; 423 `ACCOUNT_RESTRICTED` (fake-order block, NFR-27); 429 `ORDER_RATE_LIMIT`. A Telebirr start failure is **not** an error response (see step 9).

Note on the example (no promo, so `promoDiscountSantim` is 0): 294,120 − 58,824 − 0 + 5,000 = 240,296. The discount is 20 percent of 294,120 = 58,824. The displayed discounted price for that line is 235,296 (2,352.96 ETB), which matches the check in SRS section 8, item 7.

### POST /shop-orders/:id/accept

**Purpose:** Merchant accepts the order. Stock is already reserved from placement (D-5), and for Telebirr it has already left the count at payment (D-37); accept does not change stock.
**Auth:** Merchant owner or staff of the shop.
**Linked:** UC-07. FR-149, FR-152, FR-094, NFR-15, SC-26, SC-27.

Request: `{ "version": 3 }` (order version from GET).

Rules:

- Only from `placed` (409 `INVALID_STATE` otherwise). If the same merchant repeats accept on an order it already accepted: 200 with the current order (idempotent, 5.1.3).
- Before deadline (`responseDeadlineAt`). After: 409 `RESPONSE_WINDOW_CLOSED`, and the timeout job cancels it.
- Stock was already reserved when the order was placed (`POST /orders`), so accept does not change stock. Accept re-checks that each listing is still live (409 `ITEM_UNAVAILABLE`) and runs the version check, in one transaction.
- Optimistic lock: version mismatch → 409 `CHANGED_BY_OTHER` ("changed by another user, reload").

Response 200: order with `status: accepted`.

### POST /shop-orders/:id/reject

Request: `{ "reason": "out_of_stock" | "closing_soon" | "cannot_deliver" | "other", "note": "optional, max 200" }`.

Rules: `reason` required (422 `REASON_REQUIRED` if missing; `other` needs a note of at least 10 characters). Not paid yet (COD): the reservation is released. Paid (Telebirr): the items go back into stock (`restock`) and the refund is created in the same transaction. Buyer notified (FR-200).

### POST /uploads and POST /uploads/:id/complete

**Purpose:** One upload flow for every file (avatar, listing and shop photos, licences, return photos, CSV imports). Files never pass through the API body.

Request (`POST /uploads`): `{ "purpose": "listing_photo", "fileName": "brake.jpg", "sizeBytes": 812345, "contentType": "image/jpeg", "checksumSha256": "…" }`.

Rules:

- Size and type limits per purpose (FR-238). Over the limit: 422 `INVALID_FILE_TYPE` or 422 `FILE_TOO_LARGE` with the limit in `details` (FR-243).
- Same owner and same checksum already `ready`: returns the existing upload (no duplicate, FR-242).
- Storage quota (FR-248): at 100 % returns 422 `STORAGE_QUOTA_REACHED`; at 80 % the response includes a warning.
- Response 201: `{ uploadId, uploadUrl (signed PUT, 15 minutes, resumable), expiresAt }`.
- `POST /uploads/:id/complete` starts the `upload_process` job: magic-byte check, EXIF and GPS strip (FR-245), virus scan (FR-239), sizes (FR-240). Status moves to `ready` or `rejected`. The app polls `GET /uploads/:id`.
- A token that expires mid-upload does not break it: the signed URL does not need the access token (FR-244).

### POST /rider/offers/:id/accept

**Purpose:** Rider takes a delivery job.
**Auth:** Rider (status active, availability online).
**Linked:** UC-08. FR-162, FR-163, SC-29.

Rules:

- Offer must be `sent` and not expired (2 minutes). Expired: 410 `OFFER_EXPIRED`.
- Atomic: the Delivery row already exists (created at merchant accept, status `offered`). Assign with `UPDATE Delivery SET riderId = ? WHERE id = ? AND riderId IS NULL`, and only if the rider has no current job (DB-01). Mark other offers for this delivery `withdrawn`.
- Loss of the race: 409 `ALREADY_TAKEN` ("already taken", SC-29).
- Rider with cash over the limit (FR-171): 403 `CASH_LIMIT_REACHED`.

### POST /rider/jobs/:id/status

Request: `{ "to": "arrived_shop" | "picked_up" | "arrived_buyer", "clientOccurredAt": "…", "clientEventId": "uuid" }`.
`delivered` is not set here. It goes to `/delivery-code`.

Rules:

- Only the next step is allowed (FR-165). Otherwise 409 `INVALID_STEP` with the expected step.
- `picked_up` requires that the shop has confirmed hand-over (`handed-over` or rider code, FR-166). Without it: 409 `HANDOVER_NOT_CONFIRMED`.
- `clientEventId` makes it idempotent (offline sync, FR-182).

### POST /rider/jobs/:id/delivery-code

Request: `{ "code": "4821", "clientEventId": "uuid" }`.

Rules:

- Only at `arrived_buyer`. Otherwise 409 `INVALID_STEP`.
- Compare hash. Wrong: `attempts + 1`. At 5: 423 `DELIVERY_CODE_LOCKED`, Ops alerted, unlock needs `/ops/deliveries/:id/unlock-code` (FR-167).
- Right: order to `delivered`, `deliveredAt` set. Cash step for COD is then required before the job closes (FR-169); stock leaves the count when the cash is recorded (D-37). For Telebirr the stock already left at payment.
- The code is never returned in any rider or merchant response, never logged, and never sent to the rider or merchant (FR-167, FR-204). Only `GET /orders/:id/delivery-code` (the buyer of that order) returns it (FR-288).

### POST /rider/jobs/:id/cash

Request: `{ "collectedSantim": 240296, "reason": null }`.

Rules: `reason` required when `collectedSantim` differs from the expected total (DB-14). Alert Finance. Writes `CashEntry`, ledger lines, marks the COD payment `paid` and moves stock out of the count (`consume`, D-37), all in one transaction. Idempotent by `clientEventId` and one `CashEntry` per order.

### POST /admin/users/:id/suspend

Request: `{ "reason": "Repeated fake orders", "expiresAt": null }`.

Rules: reason required (min 10 characters). Sets `status = suspended`, revokes sessions within 60 seconds (FR-036). Open orders go to Ops (SC-03). Writes AuditLog. Returns 200.

### POST /finance/payout-batches/:id/approve

Rules: caller must differ from the creator when `totalNetSantim` is above the four-eyes limit (FR-228). Otherwise 403 `FOUR_EYES_REQUIRED`. Only from `pending_approval`.

### POST /admin/config/:key/versions

Request: `{ "value": 10, "effectiveAt": "2027-01-01T00:00:00Z", "reason": "Raise merchant window" }`.

Rules: Changes never affect existing orders (FR-215). `effectiveAt` must be in the future. Commission and fee keys need the Super admin role (FR-214). Writes AuditLog with before and after.

### POST /webhooks/telebirr

Rules:

- Verify signature on the raw body before parsing (NFR-26, same lesson as the worksim repo). The algorithm (RSA public key or HMAC) comes from the Telebirr spec (D-27).
- Dedupe by `providerEventId`: an event that is already **processed** returns 200 with no change. An event that exists but is not processed (an earlier attempt crashed) is processed again. Insert and processing happen in one transaction (doc 8, F-23).
- Do **not** reject old timestamps. Providers retry for hours with the original timestamp; rejecting them loses real payments. The signature plus the unique event id stop replay. The timestamp is only logged.
- Before marking a payment paid, confirm it with the provider's status API (do not trust the callback body alone).
- Paid: payment to `paid`, order to `placed`, **stock leaves the count** (`consume`, D-37), ledger posted with the Telebirr fee as Meda Garage's cost (D-6). All in one transaction.
- Failed: payment to `failed`, order to `cancelled`, reservation released.
- Success for an order already cancelled (late payment): create a refund job (SC-25). Stock is not touched (the reservation was already released).
- Always return 200 quickly for valid signatures. Heavy work goes to a job (NFR-10).

Errors: 401 `INVALID_SIGNATURE`. 500 if processing fails (the provider retries). After 5 failed processing attempts for one event, a dead-letter row and an alert are created (NFR-62). The body is not logged in full.

---

## 5.4 Rate limits

| Scope                                      | Limit                                                     | Response when exceeded |
| ------------------------------------------ | --------------------------------------------------------- | ---------------------- |
| OTP send per phone                         | 5 per hour                                                | 429 `OTP_SEND_LIMIT`   |
| OTP send per device                        | 10 per day                                                | 429 `OTP_SEND_LIMIT`   |
| OTP verify per request                     | 5 wrong codes, then 15 minute lock                        | 423 `OTP_LOCKED`       |
| Password sign-in per account               | 5 failures per 15 minutes, then 15 minute lock            | 423 `ACCOUNT_LOCKED`   |
| Password sign-in per device                | 10 per 15 minutes                                         | 429 `RATE_LIMITED`     |
| Password sign-in per IP (flood guard only) | 300 per minute                                            | 429 `RATE_LIMITED`     |
| Search                                     | 60 per minute per user or device; 1,000 per minute per IP | 429 `RATE_LIMITED`     |
| Order creation per customer                | 10 per hour                                               | 429 `ORDER_RATE_LIMIT` |
| Listing writes per shop                    | 300 per minute                                            | 429 `RATE_LIMITED`     |
| Bulk import per shop                       | 5 jobs per day                                            | 429 `RATE_LIMITED`     |
| Uploads per user                           | 50 per hour                                               | 429 `RATE_LIMITED`     |
| Webhooks                                   | Not limited, signature only                               | —                      |

**Carrier-grade NAT (NFR-72):** many Ethiopian mobile users share one public IP. Limits therefore key on account, phone and device first. IP limits are high and only stop floods. The CAPTCHA rule (FR-025) counts failures per device and per account, and per IP only above a high threshold.

Limits live in config, not code (NFR-68 cost control). Counters use the shared store (Redis or the Postgres `Job`/counter table) so limits work across instances (NFR-11).

---

## 5.5 Error codes (full list)

| HTTP | errorCode                    | Meaning                                                                                                     |
| ---- | ---------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 400  | VALIDATION_FAILED            | Input failed schema. `details` lists fields.                                                                |
| 400  | INVALID_PHONE                | Phone format not accepted                                                                                   |
| 400  | WEAK_PASSWORD                | Password rule failed                                                                                        |
| 400  | CONSENT_REQUIRED             | Missing or old document version                                                                             |
| 400  | ROLE_NOT_ALLOWED             | Role cannot be chosen at sign-up                                                                            |
| 400  | MISSING_COLUMNS              | Import file lacks required columns                                                                          |
| 401  | UNAUTHENTICATED              | No or invalid token                                                                                         |
| 401  | INVALID_CREDENTIALS          | Wrong phone or password (same message for both)                                                             |
| 401  | SESSION_EXPIRED              | Refresh token expired or revoked                                                                            |
| 401  | SESSION_REUSED               | Old refresh token used again; family revoked                                                                |
| 401  | VERIFICATION_EXPIRED         | Verification token expired                                                                                  |
| 401  | INVALID_CODE                 | Wrong OTP or delivery code. `details` shows attempts left.                                                  |
| 401  | ~~REPLAY_SUSPECTED~~         | Deprecated in v1.1. Old webhook timestamps are not rejected (see webhook rules).                            |
| 401  | INVALID_SIGNATURE            | Webhook signature failed                                                                                    |
| 401  | INVALID_SOCIAL_TOKEN         | Google or Facebook token failed server-side checks                                                          |
| 401  | MFA_CHALLENGE_EXPIRED        | MFA challenge token expired, used, or 5 wrong tries                                                         |
| 403  | FORBIDDEN                    | Role does not allow the action                                                                              |
| 403  | ~~NOT_OWNER~~                | Deprecated in v1.1. Never returned. A resource that belongs to someone else always returns 404 `NOT_FOUND`. |
| 403  | CSRF_FAILED                  | Web request without a matching CSRF token                                                                   |
| 403  | ACCOUNT_FROZEN               | Account frozen for a recycled-number review (FR-289)                                                        |
| 403  | ACCOUNT_SUSPENDED            | Account suspended or banned, with reason                                                                    |
| 403  | MFA_REQUIRED                 | Staff role without MFA session                                                                              |
| 403  | FOUR_EYES_REQUIRED           | Needs second approver                                                                                       |
| 403  | CASH_LIMIT_REACHED           | Rider over cash limit                                                                                       |
| 404  | NOT_FOUND                    | Resource missing or not visible to caller. Same response for both cases.                                    |
| 404  | FEATURE_NOT_AVAILABLE        | Feature flag is off for this city or role                                                                                      |
| 409  | CONFLICT                     | Generic conflict                                                                                            |
| 409  | PHONE_ALREADY_REGISTERED     | Number exists (register only)                                                                               |
| 409  | CART_CHANGED                 | Cart version changed                                                                                        |
| 409  | ~~OUT_OF_STOCK~~             | Deprecated in v1.1. Use 422 `INSUFFICIENT_STOCK`.                                                           |
| 409  | ITEM_UNAVAILABLE             | Listing hidden, removed or shop closed                                                                      |
| 409  | SHOP_CLOSED                  | Shop not open for orders                                                                                    |
| 409  | INVALID_STATE                | Order or other state does not allow this step                                                               |
| 409  | INVALID_STEP                 | Rider step out of order                                                                                     |
| 409  | HANDOVER_NOT_CONFIRMED       | Pickup before merchant hand-over                                                                            |
| 409  | RESPONSE_WINDOW_CLOSED       | Merchant response too late                                                                                  |
| 409  | ALREADY_TAKEN                | Another rider took the job                                                                                  |
| 409  | CHANGED_BY_OTHER             | Optimistic lock failed                                                                                      |
| 409  | PERIOD_ALREADY_BATCHED       | Period already in a payout batch                                                                            |
| 410  | OFFER_EXPIRED                | Rider offer timed out                                                                                       |
| 410  | VERIFICATION_USED            | Link or code already used                                                                                   |
| 410  | OTP_EXPIRED                  | OTP is older than 5 minutes                                                                                 |
| 410  | OTP_USED                     | OTP already used                                                                                            |
| 422  | IDEMPOTENCY_KEY_REUSED       | Same key, different body                                                                                    |
| 422  | PROMO_INVALID                | Promo code unknown, expired or used (returned as a warning in quotes, not as an error on orders)            |
| 409  | REQUEST_IN_PROGRESS          | Same `Idempotency-Key` still being processed; retry after `Retry-After`                                     |
| 409  | PAYMENT_ALREADY_STARTED      | `POST /payments/:id/start` when a checkout is already open                                                  |
| 409  | SOCIAL_ALREADY_LINKED        | This Google or Facebook account is linked to another user                                                   |
| 413  | PAYLOAD_TOO_LARGE            | JSON body over the route limit (16 KB default)                                                              |
| 422  | FILE_TOO_LARGE               | Upload size over the purpose limit; `details` has the limit                                                 |
| 422  | STORAGE_QUOTA_REACHED        | Shop storage quota full (FR-248)                                                                            |
| 422  | INSUFFICIENT_STOCK           | Stock short. `details` lists items.                                                                         |
| 422  | ADDRESS_OUTSIDE_ZONE         | Address outside delivery zones                                                                              |
| 422  | COD_LIMIT_EXCEEDED           | COD limit for this customer                                                                                 |
| 422  | CART_EMPTY                   | Quote requested with an empty cart                                                                          |
| 422  | OPTION_REQUIRED              | Variant options not chosen                                                                                  |
| 422  | QUOTE_EXPIRED                | Quote older than 10 minutes. Ask for a new quote.                                                           |
| 422  | REASON_REQUIRED              | A reason is needed (cash mismatch, admin action, decision)                                                  |
| 422  | RETURN_WINDOW_CLOSED         | Return asked after the return window (24 h default)                                                         |
| 422  | NOT_RETURNABLE               | Category marked non-returnable                                                                              |
| 422  | UPLOAD_NOT_READY             | Photo not yet scanned or ready                                                                              |
| 422  | INVALID_FILE_TYPE            | Import file is not CSV or XLSX (checked by content)                                                         |
| 422  | IMPORT_TOO_LARGE             | More than 2,000 rows                                                                                        |
| 422  | EMPTY_FILE                   | Import file has no data rows                                                                                |
| 423  | ACCOUNT_LOCKED               | Too many failed sign-ins                                                                                    |
| 423  | OTP_LOCKED                   | Too many wrong OTP codes                                                                                    |
| 423  | DELIVERY_CODE_LOCKED         | Too many wrong delivery codes                                                                               |
| 423  | PICKUP_CODE_LOCKED           | Too many wrong pickup codes (FR-287)                                                                        |
| 423  | ACCOUNT_RESTRICTED           | Account blocked from orders (fake-order rules, NFR-27)                                                      |
| 428  | CAPTCHA_REQUIRED             | Show CAPTCHA first (FR-025)                                                                                 |
| 429  | RATE_LIMITED                 | Generic rate limit                                                                                          |
| 429  | OTP_SEND_LIMIT               | OTP send limit (FR-006)                                                                                     |
| 429  | ORDER_RATE_LIMIT             | Too many orders                                                                                             |
| 502  | PAYMENT_PROVIDER_UNAVAILABLE | Telebirr could not start                                                                                    |
| 502  | UPSTREAM_ERROR               | Other provider failed. Message is generic.                                                                  |
| 503  | SMS_UNAVAILABLE              | SMS providers down (NFR-08)                                                                                 |
| 503  | MAINTENANCE                  | Maintenance mode (FR-230). `details` includes the message. Sends `Retry-After`.                             |
| 500  | INTERNAL_ERROR               | Unexpected. No stack trace or SQL in the response (checklist 6).                                            |

Rules for all errors: 429 and 503 always send `Retry-After`. No stack trace, no SQL text, no provider internals, no secret, no full phone number in `message` or `details`.

---

## 5.6 Open decisions for this doc

**Status (29 Dec 2026):** the owner accepted every recommendation in this table. They are now decisions. Still open: the minimum payout amount (D-26, to be verified) and the Telebirr signature details (D-27, from the provider's spec).

| #    | Decision                                         | Recommendation                                                                                                                                                                                                                                      |
| ---- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-1  | Auth for the clients | **Decided (D-51):** there are only web clients, so every role uses httpOnly cookies with CSRF double submit. No Bearer tokens. |
| D-9  | Error envelope shape                             | Use the team template's `ApiError` shape. Add `errorCode` and `requestId`. Accepted.                                                                                                                                                                |
| D-10 | Phone already registered at OTP request          | Showing "already registered" at `/otp/request` helps users, but lets anyone check if a number has an account. The SRS (FR-012) asks for this message. Accept it, and rate-limit the check (5.4).                                                    |
| D-5  | Stock reserved at order creation for Telebirr    | Reserve at creation (see 5.3). Release on payment failure or timeout.                                                                                                                                                                               |
| D-11 | Bulk import format                               | CSV first. XLSX in the same endpoint only if time allows.                                                                                                                                                                                           |
| D-12 | Cursor format                                    | Opaque base64 of (sort key, id). Hides internal sort fields.                                                                                                                                                                                        |
| D-36 | Telebirr start when the provider is slow or down | Order created; provider called after commit; `checkoutUrl` may be null; retry with `POST /payments/:id/start`.                                                                                                                                      |
| D-46 | Refresh retry grace                              | 30 seconds, same session, once.                                                                                                                                                                                                                     |
| D-37 | When stock leaves the count                      | **Decided:** at payment confirmation (Telebirr paid, COD cash recorded). Idempotent (5.1.3).                                                                                                                                                        |
| D-6  | Telebirr fee and settlement                      | **Decided:** Meda Garage pays the fee; money arrives at transaction time.                                                                                                                                                                           |

---

## 5.7 Checklist check (production documentation checklist 2026)

- [ ] Every endpoint has purpose, method, path, who can call it, request, response, status codes (checklist 2.1).
- [ ] Every protected action checks role and resource ownership (2.2, NFR-21).
- [ ] Account disabled or role changed: sessions and access handled (2.2, FR-035, FR-036).
- [ ] Standard response shape and error codes (2.3, section 5.5).
- [ ] Validation on the server for every input (2.3, NFR-25).
- [ ] Pagination, filter and sort rules defined (2.3).
- [ ] File limits and types stated (2.3, FR-238).
- [ ] Bulk import: partial failure rules defined (2.3, FR-088).
- [ ] Versioning and minimum app version (2.3, NFR-66).
- [ ] Rate limits and their responses (2.4, 5.4).
- [ ] Idempotency on money, orders, uploads and returns (2.4, FR-136).
- [ ] Timeouts and retry rules for external calls (2.4, doc 8).
- [ ] Webhook signature, replay protection, raw-body check (2.4, NFR-26).
- [ ] No internal errors exposed (2.4, section 6).
- [ ] Health and readiness endpoints (2.4).
- [ ] Request ID on every log (2.4, NFR-60).
- [ ] Test list for each endpoint is in doc 9 (2.5).

---

## 5.8 Traceability note

Every endpoint in 5.2 lists its use case and FR. Every UC in doc 3 has at least one endpoint here. Check this with a script before merge: a UC with no endpoint, or an endpoint with no UC, fails the review.
