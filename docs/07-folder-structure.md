# 7. Folder and File Structure

**Project:** Meda Garage · **Status:** Final draft v1.2 (backend only, D-40 decided) · **Date:** 29 Dec 2026
**Phase:** P1 for sections 7.0 to 7.9. P2 files are in 7.10 and are not created in the P1 build.
**Depends on:** 4. Database, 5. API
**Feeds into:** PR reviews (Template Steward and PR Steward), 8. Function spec, 9. Test plan

> This is the file list the reviewers check every PR against. A file in a PR that is not listed here is a question for the team, not an assumption. Add the file to this doc in the same PR.

---

## 7.0 Repository layout

This repository (`Garage-Backend`) is the **backend only** (D-40, decided). The web dashboards and the mobile apps live in their own repositories, with their own folder docs. They talk to this backend only through the HTTP API in doc 5, described by `openapi/openapi.yaml`.

"The worksim repo" in this doc means the team's earlier project. Its rules (AGENTS.md, raw-body webhooks, `middlewares/` folder) are reused here.

```
garage-backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/             Prisma generated + hand-written SQL (DB-01 to DB-28)
│   └── seed/                   Seed data (cities, categories, policies, config, admin)
├── src/
│   ├── app.ts                  Express app factory (no listen here)
│   ├── server.ts               Starts HTTP server and workers
│   ├── config/                 Env loader and typed config (no secrets in code)
│   ├── routes/                 Wiring only. No logic.
│   ├── controllers/            Read request, call service, shape response
│   ├── services/               Business rules. Calls repos and integrations.
│   ├── repos/                  Prisma queries (see 7.1.2 note)
│   ├── middlewares/            Auth, roles, validation, rate limit, idempotency, errors
│   ├── schemas/                Zod request and response schemas (source of openapi/openapi.yaml)
│   ├── serializers/            DB row to public API shape (no hidden fields leak)
│   ├── money/                  Pure money math in santim (no database, HTTP or time)
│   ├── statemachines/          Order, delivery, shop, listing, payment transitions
│   ├── integrations/           One folder per external provider (Telebirr, SMS, push, storage, maps)
│   ├── jobs/                   Worker entry, job handlers, scheduler (DB-backed)
│   ├── webhooks/               Signature check and parsers (raw body)
│   ├── security/               Hashing, OTP, encryption, token families, signed URLs
│   ├── i18n/                   English and Amharic text for SMS, push and receipts (NFR-54)
│   ├── utils/                  Stateless helpers: api-error, response envelope, clock, ids
│   └── types/                  Express augmentation, shared internal types
├── tests/                      Mirrors src/ exactly (7.4); tests/integration/ for real-Postgres tests
├── openapi/openapi.yaml        API contract for the web and mobile repos (NFR-65)
├── infra/                      Deployment notes, env templates, backup and alert configs
├── docs/                       This documentation set
├── .github/                    CI workflows, PR template, CODEOWNERS
├── .husky/                     Pre-commit and pre-push hooks
├── AGENTS.md                   Rules for AI tools
├── CLAUDE.md                   Points Claude Code to AGENTS.md (one set of rules)
├── .env.example, .nvmrc, package.json, tsconfig.json
└── README.md
```

**Rules**

- Node 22 LTS, Express 5, TypeScript, Prisma, PostgreSQL on Supabase (D-7, doc 4 4.0.1).
- One `package.json` and lockfile at the root. No frontend code in this repo.
- `src/money/` has no database, HTTP or time access. Every function takes its inputs as arguments. This keeps money rules easy to test (NFR-13).
- `src/schemas/` is the only place the API shapes are written as code. Requests are validated with them, and `openapi/openapi.yaml` is generated from them. A change to the API changes the schema, the OpenAPI file and doc 5 in the same PR; the web and mobile repos update from that file.

Note on folder name: the team template uses `middlewares/` (AGENTS.md in the worksim repo), while the doc 9 pattern uses `middleware/`. **This doc uses `middlewares/` (D-19).** The test folder must match.

---

## 7.1 Backend files

The folder tree (old 7.1.1) is now in 7.0.

### 7.1.1a Root and tooling files (this repository)

| File                                           | Purpose                                                                                                                           |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Dockerfile                                     | Multi-stage build. `runtime` target (non-root, production deps only, health check) and `migrate` target (`prisma migrate deploy`) |
| .dockerignore                                  | Keeps `.env`, `.git`, tests and docs out of the image                                                                             |
| docker-compose.yml                             | Local Postgres 16. Profile `app` adds the migrate job and the API                                                                 |
| prisma.config.ts                               | Prisma CLI config (schema and migrations paths, `DATABASE_URL`)                                                                   |
| eslint.config.js                               | ESLint flat config (typescript-eslint, Prettier compatible)                                                                       |
| vitest.config.ts                               | Test config and safe test env values                                                                                              |
| commitlint.config.js                           | Conventional Commits rules for the `commit-msg` hook                                                                              |
| .husky/pre-commit                              | lint-staged (ESLint and Prettier on staged files)                                                                                 |
| .husky/commit-msg                              | commitlint                                                                                                                        |
| .husky/pre-push                                | Lint, format check, typecheck and all tests                                                                                       |
| .github/workflows/ci.yml                       | Quality, tests on Postgres 16, audit and secret scan, Docker image smoke test                                                     |
| .github/workflows/pr-policy.yml                | Checks the PR description sections                                                                                                |
| .github/pull_request_template.md               | PR description template that passes the PR policy                                                                                 |
| .github/dependabot.yml                         | Weekly updates for npm, GitHub Actions and Docker                                                                                 |
| .editorconfig, .gitattributes, .prettierignore | Line endings and formatting                                                                                                       |
| tests/helpers/testApp.ts                       | Small Express app with the real middlewares for HTTP tests (helper, not a mirror test)                                            |

### 7.1.2 Layer rules (checked in review)

| Layer         | May call                                                                 | Must not                                                |
| ------------- | ------------------------------------------------------------------------ | ------------------------------------------------------- |
| routes        | middlewares, controllers                                                 | Contain logic, call services or Prisma                  |
| controllers   | services, serializers                                                    | Call Prisma, read raw env, make HTTP calls to providers |
| services      | repos, integrations, statemachines, money, security, jobs (enqueue only) | Read `req`, set cookies, send HTTP responses            |
| repos         | Prisma                                                                   | Contain business rules                                  |
| integrations  | HTTP clients, provider SDKs                                              | Log secrets or full payloads                            |
| jobs          | services                                                                 | Call controllers                                        |
| webhooks      | services (after signature and replay check)                              | Trust parsed JSON before the signature check            |
| statemachines | nothing (pure)                                                           | Do I/O                                                  |
| money         | nothing (pure)                                                           | Read time or DB                                         |

Repo layer note (7.1.2): the team's template calls Prisma from services directly, and AGENTS.md says the repo layer is a deliberate open decision. This doc **adds** `repos/` for the money, stock and order paths only, because transaction and lock rules are easier to test there. Decision D-20: either add `repos/` everywhere or nowhere. Do not mix two patterns in one module.

### 7.1.3 Backend files: identity and security

| File                                      | Type       | Purpose                                                                                        | Depends on                                          | Test file                                        |
| ----------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------ |
| src/routes/auth.routes.ts                 | Route      | Mounts `/auth/*`                                                                               | auth.controller                                     | tests/routes/auth.routes.test.ts                 |
| src/controllers/auth.controller.ts        | Controller | OTP, register, login, refresh, logout, password, phone, sessions                               | auth.service, otp.service, session.service          | tests/controllers/auth.controller.test.ts        |
| src/services/auth.service.ts              | Service    | Register, password login, lockout, social link                                                 | repos/user.repo, security/password, session.service | tests/services/auth.service.test.ts              |
| src/services/otp.service.ts               | Service    | Request OTP, limits, verify, lock                                                              | repos/otp.repo, security/otp, integrations/sms      | tests/services/otp.service.test.ts               |
| src/services/session.service.ts           | Service    | Create, rotate, revoke, family reuse                                                           | repos/session.repo, security/tokens                 | tests/services/session.service.test.ts           |
| src/services/social.service.ts            | Service    | Google and Facebook token verify, link rules                                                   | integrations/google, integrations/facebook          | tests/services/social.service.test.ts            |
| src/services/mfa.service.ts               | Service    | TOTP setup, verify, recovery codes                                                             | security/totp                                       | tests/services/mfa.service.test.ts               |
| src/services/user.service.ts              | Service    | Profile, avatar, deactivate, deletion request                                                  | repos/user.repo, services/data-request.service      | tests/services/user.service.test.ts              |
| src/services/data-request.service.ts      | Service    | Export and deletion steps, blockers                                                            | repos, jobs                                         | tests/services/data-request.service.test.ts      |
| src/middlewares/auth.middleware.ts        | Middleware | Reads access token (cookie or Bearer), checks status                                           | security/tokens, repos/user.repo                    | tests/middlewares/auth.middleware.test.ts        |
| src/middlewares/role.middleware.ts        | Middleware | `requireRole(...)`, `requireMfa()`                                                             | —                                                   | tests/middlewares/role.middleware.test.ts        |
| src/middlewares/owner.middleware.ts       | Middleware | Ownership helper per resource type                                                             | repos                                               | tests/middlewares/owner.middleware.test.ts       |
| src/middlewares/rate-limit.middleware.ts  | Middleware | Named limits from config (5.4)                                                                 | utils/rate-store                                    | tests/middlewares/rate-limit.middleware.test.ts  |
| src/middlewares/idempotency.middleware.ts | Middleware | Idempotency-Key handling                                                                       | repos/idempotency.repo                              | tests/middlewares/idempotency.middleware.test.ts |
| src/middlewares/validate.middleware.ts    | Middleware | Zod validation for body, params, query (uses `req.validatedQuery`, Express 5 getter rule)      | schemas                                             | tests/middlewares/validate.middleware.test.ts    |
| src/middlewares/error.middleware.ts       | Middleware | Maps ApiError and unknown errors. No stack or SQL to client.                                   | utils/api-error                                     | tests/middlewares/error.middleware.test.ts       |
| src/middlewares/request-id.middleware.ts  | Middleware | Adds `X-Request-Id`, passes to logger                                                          | utils                                               | tests/middlewares/request-id.middleware.test.ts  |
| src/middlewares/app-version.middleware.ts | Middleware | 426 when app too old (NFR-66)                                                                  | config                                              | tests/middlewares/app-version.middleware.test.ts |
| src/middlewares/maintenance.middleware.ts | Middleware | 503 when maintenance on (FR-230)                                                               | repos/announcement.repo                             | tests/middlewares/maintenance.middleware.test.ts |
| src/security/password.ts                  | Util       | Argon2id hash and verify, common-password list check                                           | argon2                                              | tests/security/password.test.ts                  |
| src/security/otp.ts                       | Util       | 6-digit generate, HMAC hash, constant-time compare                                             | crypto                                              | tests/security/otp.test.ts                       |
| src/security/tokens.ts                    | Util       | Access JWT (15 min), refresh opaque token, hash                                                | jsonwebtoken, crypto                                | tests/security/tokens.test.ts                    |
| src/security/encryption.ts                | Util       | AES-256-GCM for PII fields, key from secrets                                                   | crypto                                              | tests/security/encryption.test.ts                |
| src/security/blind-index.ts               | Util       | Keyed hash for lookup of encrypted fields                                                      | crypto                                              | tests/security/blind-index.test.ts               |
| src/security/signed-url.ts                | Util       | 15-minute signed URLs for private files (FR-247)                                               | storage                                             | tests/security/signed-url.test.ts                |
| src/security/totp.ts                      | Util       | TOTP and recovery code hashes                                                                  | otplib                                              | tests/security/totp.test.ts                      |
| src/security/common-passwords.ts          | Data       | 1,000 common passwords (FR-010)                                                                | —                                                   | tests/security/common-passwords.test.ts          |
| src/utils/auth-cookies.ts                 | Util       | Set and clear the access, refresh and csrf cookies (controllers only)                          | —                                                   | tests/utils/auth-cookies.test.ts                 |
| src/middlewares/csrf.middleware.ts        | Middleware | CSRF double submit: `X-CSRF-Token` must match the `csrf` cookie on cookie-authenticated writes | —                                                   | tests/middlewares/csrf.middleware.test.ts        |
| src/config/db.ts                          | Config     | Prisma client with the pg driver adapter                                                       | —                                                   | —                                                |
| src/constants/index.ts                    | Constants  | HTTP status, error codes (5.5), roles, cookie names                                            | —                                                   | —                                                |
| src/routes/system.routes.ts               | Routes     | `GET /health` (liveness) and `GET /ready` (database check)                                     | —                                                   | tests/routes/system.routes.test.ts               |
| src/generated/prisma/                     | Generated  | Prisma client output. Not in Git; made by `prisma generate`                                    | —                                                   | —                                                |

### 7.1.4 Backend files: catalog, listings and merchant

| File                                      | Type       | Purpose                                                             | Test file                                         |
| ----------------------------------------- | ---------- | ------------------------------------------------------------------- | ------------------------------------------------- |
| src/routes/shops.routes.ts                | Route      | `/shops/*` merchant and public                                      | tests/routes/shops.routes.test.ts                 |
| src/controllers/shop.controller.ts        | Controller | Onboarding steps, submit, hours, staff                              | tests/controllers/shop.controller.test.ts         |
| src/services/shop.service.ts              | Service    | Wizard state, submit, re-verify rules, TIN check                    | tests/services/shop.service.test.ts               |
| src/services/shop-verification.service.ts | Service    | Admin approve, reject, request info                                 | tests/services/shop-verification.service.test.ts  |
| src/services/shop-staff.service.ts        | Service    | Owner and staff roles                                               | tests/services/shop-staff.service.test.ts         |
| src/services/shop-hours.service.ts        | Service    | Open and closed rules, urgent toggle, auto-close                    | tests/services/shop-hours.service.test.ts         |
| src/services/payout-account.service.ts    | Service    | Payout details, OTP, 24-hour hold                                   | tests/services/payout-account.service.test.ts     |
| src/controllers/listing.controller.ts     | Controller | Listing CRUD, publish, hide, archive, stock                         | tests/controllers/listing.controller.test.ts      |
| src/services/listing.service.ts           | Service    | Listing rules, discount calc via money, status changes              | tests/services/listing.service.test.ts            |
| src/services/stock.service.ts             | Service    | `reserveStock`, `releaseStock`, `consumeStock`, stale check         | tests/services/stock.service.test.ts              |
| src/services/listing-history.service.ts   | Service    | Append price and quantity history                                   | tests/services/listing-history.service.test.ts    |
| src/services/moderation.service.ts        | Service    | Keyword rules, queues, suspend                                      | tests/services/moderation.service.test.ts         |
| src/services/part-proposal.service.ts     | Service    | New catalog part, duplicate check                                   | tests/services/part-proposal.service.test.ts      |
| src/services/import.service.ts            | Service    | CSV and XLSX parse, row validation, idempotent upsert, error report | tests/services/import.service.test.ts             |
| src/services/search.service.ts            | Service    | Search query, typo tolerance, filters, cursor                       | tests/services/search.service.test.ts             |
| src/services/fitment.service.ts           | Service    | Fitment import, versions, verified badge rules                      | tests/services/fitment.service.test.ts            |
| src/services/favourite.service.ts         | Service    | Favourites and recent searches                                      | tests/services/favourite.service.test.ts          |
| src/repos/listing.repo.ts                 | Repo       | Listing queries and locked updates                                  | tests/repos/listing.repo.test.ts (integration DB) |
| src/repos/search.repo.ts                  | Repo       | Search SQL (tsvector, trigram)                                      | tests/repos/search.repo.test.ts (integration DB)  |

### 7.1.5 Backend files: ordering, money, delivery

| File                                                               | Type       | Purpose                                                            | Test file                                       |
| ------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------ | ----------------------------------------------- |
| src/routes/cart.routes.ts, orders.routes.ts, shop-orders.routes.ts | Routes     | Wiring                                                             | tests/routes/*.test.ts                          |
| src/controllers/cart.controller.ts                                 | Controller | Cart endpoints                                                     | tests/controllers/cart.controller.test.ts       |
| src/services/cart.service.ts                                       | Service    | Add, change, replace shop, cart version                            | tests/services/cart.service.test.ts             |
| src/services/quote.service.ts                                      | Service    | Server totals for checkout quote                                   | tests/services/quote.service.test.ts            |
| src/services/order.service.ts                                      | Service    | Place order (transaction), cancel, reorder                         | tests/services/order.service.test.ts            |
| src/services/order-acceptance.service.ts                           | Service    | Accept, reject, handed-over                                        | tests/services/order-acceptance.service.test.ts |
| src/services/order-timeout.service.ts                              | Service    | Auto-cancel and reminders                                          | tests/services/order-timeout.service.test.ts    |
| src/services/delivery.service.ts                                   | Service    | Offers, accept, steps, code, unreachable                           | tests/services/delivery.service.test.ts         |
| src/services/delivery-code.service.ts                              | Service    | Code hash, attempts, lock                                          | tests/services/delivery-code.service.test.ts    |
| src/services/cash.service.ts                                       | Service    | Cash collected, mismatch, limit check                              | tests/services/cash.service.test.ts             |
| src/services/rider.service.ts                                      | Service    | Rider profile, availability, location                              | tests/services/rider.service.test.ts            |
| src/services/dispatch.service.ts                                   | Service    | Unassigned list, assign, reassign, escalate                        | tests/services/dispatch.service.test.ts         |
| src/services/delivery-sync.service.ts                              | Service    | Ordered offline event replay with clientEventId                    | tests/services/delivery-sync.service.test.ts    |
| src/services/payment.service.ts                                    | Service    | Create payment, status, recheck, refund trigger                    | tests/services/payment.service.test.ts          |
| src/services/refund.service.ts                                     | Service    | Refund create, retry, exception, four-eyes                         | tests/services/refund.service.test.ts           |
| src/services/ledger.service.ts                                     | Service    | Double-entry lines, balance check                                  | tests/services/ledger.service.test.ts           |
| src/services/commission.service.ts                                 | Service    | Commission per order and per period                                | tests/services/commission.service.test.ts       |
| src/services/payout.service.ts                                     | Service    | Batch build, approve, export, mark paid, retries                   | tests/services/payout.service.test.ts           |
| src/services/receipt.service.ts                                    | Service    | Receipt data and PDF render                                        | tests/services/receipt.service.test.ts          |
| src/services/zone.service.ts                                       | Service    | Point in polygon, fee calc input                                   | tests/services/zone.service.test.ts             |
| src/services/promo.service.ts                                      | Service    | Promo validation, one use                                          | tests/services/promo.service.test.ts            |
| src/money/index.ts                                                 | Wrapper    | Re-exports the money functions (7.5) with Prisma BigInt conversion | tests/money/index.test.ts                       |
| src/statemachines/order.machine.ts                                 | Pure       | Allowed order transitions (doc 4, 4.4)                             | tests/statemachines/order.machine.test.ts       |
| src/statemachines/delivery.machine.ts                              | Pure       | Rider steps                                                        | tests/statemachines/delivery.machine.test.ts    |
| src/statemachines/payment.machine.ts                               | Pure       | Payment states                                                     | tests/statemachines/payment.machine.test.ts     |
| src/statemachines/shop.machine.ts                                  | Pure       | Shop verification states                                           | tests/statemachines/shop.machine.test.ts        |
| src/statemachines/listing.machine.ts                               | Pure       | Listing states                                                     | tests/statemachines/listing.machine.test.ts     |
| src/statemachines/return.machine.ts                                | Pure       | Return and dispute states                                          | tests/statemachines/return.machine.test.ts      |

`src/money/` (pure) holds `computeDisplayPrice`, `computeGrandTotal`, `computeDeliveryFee`, `computeCommission`, `computeRefund`, `computePromoDiscount`, `toEtbString`. Tests live in `tests/money/` (7.5).

### 7.1.6 Backend files: returns, reviews, notifications, admin, finance, call center

| File                                          | Type    | Purpose                                                  | Test file                                            |
| --------------------------------------------- | ------- | -------------------------------------------------------- | ---------------------------------------------------- |
| src/services/return.service.ts                | Service | Create return within window, evidence, merchant response | tests/services/return.service.test.ts                |
| src/services/return-decision.service.ts       | Service | Admin decision, refund amount, ledger adjust             | tests/services/return-decision.service.test.ts       |
| src/services/dispute.service.ts               | Service | One dispute, second decision final                       | tests/services/dispute.service.test.ts               |
| src/services/review.service.ts                | Service | Submit, edit window, verified purchase only              | tests/services/review.service.test.ts                |
| src/services/review-moderation.service.ts     | Service | Hold rules, phone and link detection, hide               | tests/services/review-moderation.service.test.ts     |
| src/services/report.service.ts                | Service | Reports, auto-hide after 3 reports (FR-198)              | tests/services/report.service.test.ts                |
| src/services/notification.service.ts          | Service | Create notification, dedupe, categories, critical rules  | tests/services/notification.service.test.ts          |
| src/services/notification-dispatch.service.ts | Service | Push, SMS fallback after 60 s, retry                     | tests/services/notification-dispatch.service.test.ts |
| src/services/config.service.ts                | Service | Versioned config read at effective time                  | tests/services/config.service.test.ts                |
| src/services/feature-flag.service.ts          | Service | Flags per city and role                                  | tests/services/feature-flag.service.test.ts          |
| src/services/audit.service.ts                 | Service | Write AuditLog (append only)                             | tests/services/audit.service.test.ts                 |
| src/services/admin.service.ts                 | Service | Overview metrics, user actions with reason               | tests/services/admin.service.test.ts                 |
| src/services/report-export.service.ts         | Service | CSV export, streaming, row limit                         | tests/services/report-export.service.test.ts         |
| src/services/go-no-go.service.ts              | Service | Seven Phase 1 metrics vs targets                         | tests/services/go-no-go.service.test.ts              |
| src/services/call.service.ts                  | Service | Call log, masked phone, notes encrypted                  | tests/services/call.service.test.ts                  |
| src/services/assisted-order.service.ts        | Service | Agent-created order with consent evidence                | tests/services/assisted-order.service.test.ts        |
| src/services/light-profile.service.ts         | Service | Caller without account, converts on register             | tests/services/light-profile.service.test.ts         |
| src/services/field-shop.service.ts            | Service | Field-agent draft merchant with OTP consent              | tests/services/field-shop.service.test.ts            |
| src/services/consent.service.ts               | Service | Consent records, re-accept blocking                      | tests/services/consent.service.test.ts               |
| src/services/policy.service.ts                | Service | Current versions, effective dates                        | tests/services/policy.service.test.ts                |

### 7.1.7 Backend files: integrations, webhooks and jobs

| File                                            | Type      | Purpose                                                              | Test file                                              |
| ----------------------------------------------- | --------- | -------------------------------------------------------------------- | ------------------------------------------------------ |
| src/integrations/sms/sms.gateway.ts             | Interface | `send(to, text, options)`                                            | tests/integrations/sms/sms.gateway.test.ts             |
| src/integrations/sms/primary-sms.ts             | Adapter   | Primary SMS provider                                                 | tests/integrations/sms/primary-sms.test.ts             |
| src/integrations/sms/secondary-sms.ts           | Adapter   | Fallback SMS provider (NFR-08)                                       | tests/integrations/sms/secondary-sms.test.ts           |
| src/integrations/telebirr/telebirr.client.ts    | Adapter   | Create checkout, query status, refund                                | tests/integrations/telebirr/telebirr.client.test.ts    |
| src/integrations/telebirr/telebirr.signature.ts | Util      | Verify callback signature on raw bytes                               | tests/integrations/telebirr/telebirr.signature.test.ts |
| src/integrations/push/push.gateway.ts           | Adapter   | Firebase Cloud Messaging send                                        | tests/integrations/push/push.gateway.test.ts           |
| src/integrations/maps/maps.client.ts            | Adapter   | Reverse geocode, distance (with fallback to manual)                  | tests/integrations/maps/maps.client.test.ts            |
| src/integrations/storage/object-storage.ts      | Adapter   | Put, get, signed URL, delete (encrypted at rest)                     | tests/integrations/storage/object-storage.test.ts      |
| src/integrations/scanner/malware-scan.ts        | Adapter   | Virus scan before file is ready (FR-239)                             | tests/integrations/scanner/malware-scan.test.ts        |
| src/integrations/google/google-oauth.ts         | Adapter   | Verify Google ID token                                               | tests/integrations/google/google-oauth.test.ts         |
| src/integrations/facebook/facebook-oauth.ts     | Adapter   | Verify Facebook token                                                | tests/integrations/facebook/facebook-oauth.test.ts     |
| src/integrations/email/email.gateway.ts         | Adapter   | Optional email (FR-031)                                              | tests/integrations/email/email.gateway.test.ts         |
| src/webhooks/telebirr.webhook.ts                | Handler   | Raw body, signature, dedupe by event id (no timestamp rejection)     | tests/webhooks/telebirr.webhook.test.ts                |
| src/webhooks/sms-delivery.webhook.ts            | Handler   | Delivery reports                                                     | tests/webhooks/sms-delivery.webhook.test.ts            |
| src/jobs/worker.ts                              | Entry     | Pulls due jobs from `Job` table, locks, runs                         | tests/jobs/worker.test.ts                              |
| src/jobs/scheduler.ts                           | Entry     | Enqueues recurring jobs (daily ledger check, stale stock, retention) | tests/jobs/scheduler.test.ts                           |
| src/jobs/handlers/order-timeout.job.ts          | Handler   | Merchant response timeout                                            | tests/jobs/handlers/order-timeout.job.test.ts          |
| src/jobs/handlers/delivery-offer-expire.job.ts  | Handler   | Offer expiry                                                         | tests/jobs/handlers/delivery-offer-expire.job.test.ts  |
| src/jobs/handlers/payment-recheck.job.ts        | Handler   | Pending payment re-check                                             | tests/jobs/handlers/payment-recheck.job.test.ts        |
| src/jobs/handlers/send-notification.job.ts      | Handler   | Push and SMS                                                         | tests/jobs/handlers/send-notification.job.test.ts      |
| src/jobs/handlers/payout-batch.job.ts           | Handler   | Weekly batch build                                                   | tests/jobs/handlers/payout-batch.job.test.ts           |
| src/jobs/handlers/import-csv.job.ts             | Handler   | Bulk import in background                                            | tests/jobs/handlers/import-csv.job.test.ts             |
| src/jobs/handlers/retention-purge.job.ts        | Handler   | Retention rules (NFR-38)                                             | tests/jobs/handlers/retention-purge.job.test.ts        |
| src/jobs/handlers/stale-stock.job.ts            | Handler   | 14 and 21 day rules (FR-095)                                         | tests/jobs/handlers/stale-stock.job.test.ts            |
| src/jobs/handlers/ledger-check.job.ts           | Handler   | Daily reconciliation (NFR-14)                                        | tests/jobs/handlers/ledger-check.job.test.ts           |
| src/jobs/handlers/data-export.job.ts            | Handler   | Zip export (FR-048)                                                  | tests/jobs/handlers/data-export.job.test.ts            |
| src/jobs/handlers/report-build.job.ts           | Handler   | Monthly commission and go/no-go                                      | tests/jobs/handlers/report-build.job.test.ts           |

### 7.1.8 Backend files: config, utils, types and server

| File                                  | Type     | Purpose                                                                                               | Test file                                    |
| ------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| src/config/env.ts                     | Config   | Typed env, fails on missing required                                                                  | tests/config/env.test.ts                     |
| src/config/limits.ts                  | Config   | Rate limits (5.4) and business timers (defaults from ConfigVersion)                                   | tests/config/limits.test.ts                  |
| src/utils/api-error.ts                | Util     | `ApiError(status, errorCode, message, details?)`                                                      | tests/utils/api-error.test.ts                |
| src/utils/response.ts                 | Util     | Success envelope                                                                                      | tests/utils/response.test.ts                 |
| src/utils/clock.ts                    | Util     | Injected clock (tests use fake time)                                                                  | tests/utils/clock.test.ts                    |
| src/utils/ids.ts                      | Util     | UUID v7 and order number generator                                                                    | tests/utils/ids.test.ts                      |
| src/utils/phone.ts                    | Util     | Normalise to E.164, mask for display                                                                  | tests/utils/phone.test.ts                    |
| src/utils/logger.ts                   | Util     | Pino logger with redaction list                                                                       | tests/utils/logger.test.ts                   |
| src/utils/redact.ts                   | Util     | Field redaction list (password, token, code, phone)                                                   | tests/utils/redact.test.ts                   |
| src/utils/rate-store.ts               | Util     | Counter store abstraction                                                                             | tests/utils/rate-store.test.ts               |
| src/types/express.d.ts                | Types    | `req.user`, `req.validatedQuery` (Express 5 makes `req.query` read-only, so validated values go here) | —                                            |
| src/services/upload.service.ts        | Service  | Upload init, complete, quota, dedupe (doc 8, F-47)                                                    | tests/services/upload.service.test.ts        |
| src/jobs/upload-process.job.ts        | Job      | Magic bytes, EXIF strip, scan, resize                                                                 | tests/jobs/upload-process.job.test.ts        |
| src/services/device.service.ts        | Service  | Push token register and remove                                                                        | tests/services/device.service.test.ts        |
| src/services/app-config.service.ts    | Service  | Flags, maintenance, minimum app version for `GET /app-config`                                         | tests/services/app-config.service.test.ts    |
| src/services/legal.service.ts         | Service  | Legal documents, versions, re-accept                                                                  | tests/services/legal.service.test.ts         |
| src/services/analytics.service.ts     | Service  | Consent-checked analytics events, no personal data                                                    | tests/services/analytics.service.test.ts     |
| src/services/block.service.ts         | Service  | User blocks                                                                                           | tests/services/block.service.test.ts         |
| src/services/special-offer.service.ts | Service  | Special offer request and approval                                                                    | tests/services/special-offer.service.test.ts |
| src/services/pickup.service.ts        | Service  | Ready for pickup, pickup code check (doc 8, F-50)                                                     | tests/services/pickup.service.test.ts        |
| src/services/share.service.ts         | Service  | Public data for share pages (FR-284)                                                                  | tests/services/share.service.test.ts         |
| src/jobs/complete-order.job.ts        | Job      | Move delivered orders to completed after the return window (doc 8, F-48)                              | tests/jobs/complete-order.job.test.ts        |
| openapi/openapi.yaml                  | Contract | OpenAPI 3.1 file made from `src/schemas/`; checked in CI against doc 5                                | —                                            |
| src/app.ts                            | App      | Express factory                                                                                       | tests/app.test.ts                            |
| src/server.ts                         | Entry    | Listen, graceful shutdown                                                                             | tests/server.test.ts                         |

### 7.1.8a Current files in this repository vs target names

The repository today has a template skeleton. Rename these when the first feature PR lands (D-19, extended to file names: kebab-case everywhere).

| Current file                              | Target name (this doc)                   | Note                                                                              |
| ----------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------- |
| src/utils/ApiError.ts                     | src/utils/api-error.ts                   | Add `errorCode` and `details` (doc 10, C-07)                                      |
| src/utils/ApiResponse.ts                  | src/utils/response.ts                    | —                                                                                 |
| src/middlewares/rateLimiter.middleware.ts | src/middlewares/rate-limit.middleware.ts | Move to a shared store (C-05)                                                     |
| src/middlewares/validate.middleware.ts    | same                                     | Stop assigning `req.query` (Express 5 TypeError); use `req.validatedQuery` (C-06) |
| src/config/env.ts                         | same                                     | Rename `JWT_SECRET` → `JWT_ACCESS_SECRET`; access token 15 min, not 7 days (C-03) |
| prisma/schema.prisma                      | same                                     | Empty today; build from doc 4                                                     |
| .nvmrc (20)                               | .nvmrc (22)                              | Node 20 is end of life (C-09)                                                     |

Missing today and listed above: upload, device, app-config, legal, analytics, block, special offer, pickup and share services.

### 7.1.9 Backend: routes list (wiring only)

`auth`, `users`, `shops`, `catalog`, `listings`, `search`, `cart`, `checkout`, `orders`, `shop-orders`, `shop-returns`, `payments`, `rider`, `ops`, `returns`, `reviews`, `reports`, `notifications`, `devices`, `uploads`, `files`, `legal`, `app-config`, `share`, `surveys`, `analytics`, `finance`, `admin`, `agent`, `field`, `webhooks`, `system` (health, ready, version at the root, not under `/api/v1`).

Route order matters: the global middleware order is: 0. `app.set('trust proxy', <exact hop count>)` (NFR-72). Never `true`.

1. request-id (server makes its own id; client id kept as `clientRequestId` only if it is a UUID)
2. logger (pino-http with redaction of `authorization`, `cookie`, `set-cookie`, `x-csrf-token` headers and the `redact.ts` field list, NFR-74)
3. security headers (HSTS, CSP for web, `X-Robots-Tag: noindex`)
4. CORS (exact origins from `CORS_ORIGINS`)
5. rate limit (global flood guard, **before** body parsing so big bodies are not parsed for blocked clients)
6. app-version (for mobile)
7. maintenance
8. webhook routes with raw body parser (64 KB)
9. JSON body parser (default 16 KB; route-level 100 KB for `/rider/sync` and bulk update)
10. routes (per-route rate limits inside)
11. not-found
12. error handler (last)

Webhook routes (step 8) are mounted **before** the JSON body parser, with a raw body parser, so signatures are checked on the exact bytes (worksim lesson, doc 9 tests this).

---

## 7.2 to 7.3 Web and mobile apps (not in this repository)

Not in this repository (D-40). Rules the backend relies on:

- Web dashboards use httpOnly cookies and send `X-CSRF-Token` (doc 5, 5.1.1).
- Mobile apps use Bearer tokens kept in Keychain or Keystore only, send `X-App-Version`, and keep the `Idempotency-Key` and `clientEventId` of every pending action until the server answers (doc 5, 5.1.3).
- Both build their API client from `openapi/openapi.yaml`.

---

## 7.4 Tests folder rule

- Test file path mirrors the source path exactly under `tests/`.
- Integration tests with a real Postgres database live in `tests/integration/` (they do not mirror one source file).
- End-to-end journeys run from the web and mobile repos against staging (doc 9).
- Name pattern: `<name>.test.ts`.
- No test file is placed next to source code.

---

## 7.5 Money, schemas and text (inside `src/`)

| File                           | Purpose                                                                                         | Test file                             |
| ------------------------------ | ----------------------------------------------------------------------------------------------- | ------------------------------------- |
| src/money/santim.ts            | Parse and format ETB, santim ↔ ETB string                                                       | tests/money/santim.test.ts            |
| src/money/display-price.ts     | `computeDisplayPrice(priceSantim, discountPercent)`                                             | tests/money/display-price.test.ts     |
| src/money/fees.ts              | `computeDeliveryFee(zone, distanceMeters)` with rounding                                        | tests/money/fees.test.ts              |
| src/money/commission.ts        | `computeCommission(gross, bps)`                                                                 | tests/money/commission.test.ts        |
| src/money/totals.ts            | `computeGrandTotal(items, discount, promo, fee)`: items − discount − promo + fee, never below 0 | tests/money/totals.test.ts            |
| src/money/refund.ts            | `computeRefund(order, lines, reason)`: refund amount rules (doc 8, F-33)                        | tests/money/refund.test.ts            |
| src/money/promo.ts             | `computePromoDiscount(code, itemsSubtotal)` (D-47)                                              | tests/money/promo.test.ts             |
| src/schemas/auth.schema.ts     | Register, login, OTP request and verify                                                         | tests/schemas/auth.schema.test.ts     |
| src/schemas/order.schema.ts    | Place order, cart                                                                               | tests/schemas/order.schema.test.ts    |
| src/schemas/delivery.schema.ts | Rider steps, delivery code (4 digits, FR-167), pickup code (6 characters, FR-287)               | tests/schemas/delivery.schema.test.ts |
| src/schemas/listing.schema.ts  | Listing, price, discount range                                                                  | tests/schemas/listing.schema.test.ts  |
| src/schemas/errors.ts          | errorCode list (doc 5, 5.5)                                                                     | tests/schemas/errors.test.ts          |
| src/i18n/en.json, am.json      | SMS, push and receipt text                                                                      | Lint: same keys in both (NFR-54)      |

---

## 7.6 Config and environment files (no secrets in repo)

| File                          | Commit?         | Contents                                                   |
| ----------------------------- | --------------- | ---------------------------------------------------------- |
| .env.example                  | Yes             | Variable names and fake values like `your_otp_pepper_here` |
| .env                          | No (gitignored) | Real local values                                          |
| infra/env/staging.template    | Yes             | Names only                                                 |
| infra/env/production.template | Yes             | Names only                                                 |

Secrets list (names only, stored in the secrets manager, NFR-24):

| Name                                                           | Used by                                                                     |
| -------------------------------------------------------------- | --------------------------------------------------------------------------- |
| DATABASE_URL                                                   | Supabase **pooled** connection string, used by the app (doc 4, 4.0.1)       |
| DIRECT_URL                                                     | Supabase **direct** connection string, used only by `prisma migrate deploy` |
| JWT_ACCESS_SECRET, JWT_KEY_ID                                  | Auth (the current code reads `JWT_SECRET`; rename, doc 10 C-03)             |
| REFRESH_TOKEN_PEPPER                                           | Hash of refresh tokens                                                      |
| CSRF_SECRET                                                    | Web double-submit token                                                     |
| CAPTCHA_SECRET                                                 | CAPTCHA verify (FR-025)                                                     |
| OTP_PEPPER                                                     | OTP hashing                                                                 |
| FIELD_ENCRYPTION_KEY                                           | PII encryption                                                              |
| BLIND_INDEX_KEY                                                | Lookup of encrypted fields                                                  |
| SMS_PRIMARY_KEY, SMS_SECONDARY_KEY                             | SMS                                                                         |
| TELEBIRR_APP_ID, TELEBIRR_MERCHANT_APP_ID, TELEBIRR_SHORT_CODE | Payments (ids, not secret but kept with them)                               |
| TELEBIRR_APP_KEY, TELEBIRR_PRIVATE_KEY, TELEBIRR_PUBLIC_KEY    | Request signing and callback verify (D-27)                                  |
| FCM_SERVICE_ACCOUNT                                            | Push                                                                        |
| MAPS_API_KEY                                                   | Maps                                                                        |
| STORAGE_ACCESS_KEY, STORAGE_SECRET_KEY                         | Object storage (Supabase Storage S3 keys for now)                           |
| SUPABASE_SERVICE_ROLE_KEY                                      | Server-only, if a Supabase admin API is used. Never in a client app.        |
| GOOGLE_CLIENT_ID, FACEBOOK_APP_ID, FACEBOOK_APP_SECRET         | Social sign-in verify                                                       |
| SENTRY_DSN                                                     | Error tracking                                                              |

Non-secret config (in `.env.example` with real defaults): `SMS_ALLOWLIST` (staging only: team test numbers, D-34), `CORS_ORIGINS`, `TRUST_PROXY_HOPS`, `PUBLIC_WEB_URL`, `SHARE_BASE_URL`, `LOG_LEVEL`, `NODE_ENV`.

Rule: The secret scan in CI blocks any value matching a known pattern. Log lines never contain these values (doc 9, security tests).

---

## 7.7 Creation order (for AI-assisted, one file per prompt)

Build in this order. Each file may depend only on files above it. This follows the team rule that dependent files must already exist.

1. `prisma/schema.prisma` and hand-written SQL for DB-01 to DB-28 (doc 4). Run migration on a test database.
2. `src/money/*` (pure, test first).
3. `src/schemas/*` and the OpenAPI generator.
4. `src/config/env.ts`, `utils/*`, `security/*` (pure helpers).
5. `src/statemachines/*` (pure).
6. `src/repos/*` for user, session, otp.
7. `src/services/otp.service.ts`, `session.service.ts`, `auth.service.ts`.
8. `src/middlewares/*` (auth, validate, error, request-id, rate-limit, idempotency).
9. `src/controllers/auth.controller.ts`, `src/routes/auth.routes.ts`, `src/app.ts`.
10. Auth integration tests (doc 9, 9.3.6) must pass before continuing.
11. `shop`, `listing`, `stock`, `search` services and repos.
12. `cart`, `quote`, `order`, `order-acceptance`, `order-timeout`.
13. `payment.service`, `integrations/telebirr/*`, `webhooks/telebirr.webhook.ts`.
14. `jobs/*` (worker and order timeout first, because timers depend on them).
15. `delivery`, `delivery-code`, `cash`, `rider`, `dispatch`, `delivery-sync`.
16. `refund`, `ledger`, `commission`, `payout`, `receipt`.
17. `return`, `dispute`, `review`, `report`.
18. `notification` services and push and SMS gateways.
19. `admin`, `config`, `zone`, `feature-flag`, `audit`, `go-no-go`.
20. `agent`, `call`, `assisted-order`, `light-profile`, `field-shop`.
21. Publish `openapi/openapi.yaml` for the web and mobile repos (they build in their own repos).
22. P2 only, after the go decision: booking, provider onboarding, escrow, warranty, fleet (7.10).

---

## 7.8 Checklist check (production documentation checklist 2026)

- [ ] Every new file is listed in this doc before the PR is opened (PR steward rule).
- [ ] Layer rules followed (routes, controllers, services, repos, integrations) (7.1.2).
- [ ] Folder naming chosen once (`middlewares/` or `middleware/`) and used everywhere (D-19).
- [ ] No secret in code, config examples or logs (7.6, NFR-24, NFR-30).
- [ ] Config values come from env or ConfigVersion, not from code constants (7.1.8).
- [ ] Jobs use the DB-backed queue, not in-memory timers (NFR-09).
- [ ] Webhooks use raw body and replay check (7.1.7, NFR-26).
- [ ] Every file has a test file in the mirror path (7.4).
- [ ] Migrations are in the same PR as schema changes (doc 4, 4.8).
- [ ] Every write that changes money, stock or state has an idempotency rule (doc 5, 5.1.3).

---

## 7.9 Open decisions for this doc

**Status (29 Dec 2026):** the owner accepted every recommendation in this table. They are now decisions. Still open: the minimum payout amount (D-26, to be verified) and the Telebirr signature details (D-27, from the provider's spec).

| #    | Decision                         | Recommendation                                                                                                                 |
| ---- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| D-19 | `middlewares/` or `middleware/`  | `middlewares/` (team template)                                                                                                 |
| D-20 | Repo layer everywhere or nowhere | Add `repos/` for money, stock, orders, and use Prisma directly in other services only if the team agrees. Do not mix patterns. |
| D-40 | Repository layout                | **Decided:** this repo = backend only (7.0).                                                                                   |
| D-7  | Database host                    | **Decided for now:** Supabase (doc 4, 4.0.1).                                                                                  |

D-14, D-21 and D-22 (mobile framework, mobile E2E tool, certificate pinning) are decided in the mobile repo.

---

## 7.10 Phase 2 files (not created in the P1 build)

Folders and files below are reserved. Do not create them in P1 PRs. Each one needs the P2 go decision first. Names match doc 4 4.2.13 and doc 8 section 8.4.

| File                                                                                                      | Type       | Purpose                                                        | Phase | Test file                                               |
| --------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------- | ----- | ------------------------------------------------------- |
| src/routes/providers.routes.ts, bookings.routes.ts, escrow.routes.ts, warranty.routes.ts, fleet.routes.ts | Route      | Wiring. Mounted, but return 404 while the feature flag is off. | P2    | tests/routes/*.test.ts                                  |
| src/controllers/provider.controller.ts                                                                    | Controller | Provider profile and services                                  | P2    | tests/controllers/provider.controller.test.ts           |
| src/services/provider.service.ts                                                                          | Service    | Provider profile and capacity                                  | P2    | tests/services/provider.service.test.ts                 |
| src/services/provider-onboarding.service.ts                                                               | Service    | Reuses the shop wizard, adds services and capacity steps       | P2    | tests/services/provider-onboarding.service.test.ts      |
| src/services/booking.service.ts                                                                           | Service    | Create, accept, reject, complete bookings                      | P2    | tests/services/booking.service.test.ts                  |
| src/services/booking-slot.service.ts                                                                      | Service    | Slot creation and double-booking guard                         | P2    | tests/services/booking-slot.service.test.ts             |
| src/services/booking-review.service.ts                                                                    | Service    | Reviews after completed bookings only                          | P2    | tests/services/booking-review.service.test.ts           |
| src/services/escrow.service.ts                                                                            | Service    | Hold, release on buyer confirm, auto-release, dispute hold     | P2    | tests/services/escrow.service.test.ts                   |
| src/services/warranty.service.ts                                                                          | Service    | Warranty terms per part                                        | P2    | tests/services/warranty.service.test.ts                 |
| src/services/warranty-claim.service.ts                                                                    | Service    | Claim flow and mediation state                                 | P2    | tests/services/warranty-claim.service.test.ts           |
| src/services/fleet.service.ts                                                                             | Service    | Fleet accounts, members, approvals, bulk pricing               | P2    | tests/services/fleet.service.test.ts                    |
| src/statemachines/booking.machine.ts                                                                      | Pure       | Booking states                                                 | P2    | tests/statemachines/booking.machine.test.ts             |
| src/integrations/escrow/escrow-partner.client.ts                                                          | Adapter    | Licensed escrow partner (needs legal approval first)           | P2    | tests/integrations/escrow/escrow-partner.client.test.ts |

Changes to P1 files that P2 needs (add in the P2 PR, not before):

- `quote.service.ts`: installer fee line (`installerFeeSantim`), P2 only.
- `order.service.ts`: merged cart with a provider (FR-273, FR-274), P2 only.
