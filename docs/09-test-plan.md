# 9. Test Plan and Test Files

**Project:** Meda Garage · **Status:** Final draft v1.2 (for review, updated with owner decisions D-6, D-7, D-26, D-34, D-35, D-37, D-39) · **Date:** 29 Dec 2026
**Phase:** P1 for sections 9.0 to 9.15 and 9.17 to 9.22. P2 placeholders are in 9.16 and are skipped in P1 CI.
**Depends on:** 3. Use Cases, 4. Database, 5. API, 6. Frontend, 7. Folder structure, 8. Function spec · SRS section 2, 3, 5 (scenarios SC-01 to SC-50)
**Feeds into:** Test file creation (empty but failing before implementation, in the order of doc 7, 7.7)

> Rule: a test is written before the code it checks. Every test file mirrors its source file (doc 7, 7.4). Every case below has an ID. The IDs are used in PR descriptions and in the coverage check (9.18).

---

## 9.0 Scope and phase

| Area                               | P1                       | P2                                 |
| ---------------------------------- | ------------------------ | ---------------------------------- |
| Backend unit and integration tests | Yes (all sections below) | Placeholders only (9.16)           |
| Web (admin, finance, merchant web) | Yes                      | Placeholders only                  |
| Mobile (customer, merchant, rider) | Yes                      | Placeholders only                  |
| End-to-end journeys                | 8 P1 journeys (9.12)     | 3 P2 journeys (9.16)               |
| Performance, load, restore         | Yes (9.11)               | Repeat at P2 go                    |
| Security                           | Yes (9.9)                | Repeat, plus escrow partner checks |

Phase 2 tests are not run in P1 CI. They are written as skipped placeholders, so the list exists and nobody forgets them.

---

## 9.1 Test strategy and tools

| Level              | What it checks                                                                                                                                | Tool (D-31)                                                                  | Where it runs                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------ |
| Unit               | One pure function or one service with mocks                                                                                                   | Vitest                                                                       | Every PR, local hook                             |
| Integration (DB)   | Services with a real Postgres database, including DB constraints                                                                              | Vitest + Testcontainers or a Postgres service container                      | Every PR in CI                                   |
| API (HTTP)         | Routes, middleware, validation, envelope and error codes                                                                                      | Vitest + Supertest                                                           | Every PR in CI                                   |
| Contract           | Backend responses match `openapi/openapi.yaml` (made from the Zod schemas in `src/schemas/`); web and mobile repos test against the same file | Zod schemas + OpenAPI diff                                                   | Every PR in CI                                   |
| Component          | Web and mobile screens in each state (doc 6, 6.3)                                                                                             | Vitest + Testing Library (web); Jest + React Native Testing Library (mobile) | In the web and mobile repos (D-40)               |
| End-to-end, web    | Admin and merchant web journeys against staging                                                                                               | Playwright                                                                   | Nightly and before release, from the web repo    |
| End-to-end, mobile | Customer, merchant and rider journeys on Android against staging                                                                              | Maestro (D-21)                                                               | Nightly and before release, from the mobile repo |
| Security           | Access control, secrets, injection, upload safety                                                                                             | Vitest suites + OWASP ZAP baseline scan                                      | Every PR (unit and API), weekly (scan)           |
| Performance        | Search latency, API p95, bulk import                                                                                                          | k6                                                                           | Before pilot and monthly                         |
| Restore            | Backup restore into a clean database                                                                                                          | Script + checklist                                                           | Before pilot, then monthly (NFR-07)              |
| Accessibility      | Contrast, labels, text scale                                                                                                                  | axe (web), Accessibility Scanner (Android), manual TalkBack                  | Every PR (web), before pilot (mobile)            |

### 9.1.1 Test data and test accounts

- A seed script creates one account per role, with MFA enabled for staff: customer, merchant_owner (verified shop), merchant_staff, merchant_pending (not verified), rider (active, online), rider_suspended, field_agent, call_center, admin_ops, finance, super_admin. Names in seed data are obviously fake (NFR-69).
- External providers are mocked in every automated test: SMS, push, Telebirr, maps, storage scanner, Google and Facebook. Staging uses the real telecom SMS gateway, but only sends to an allow-list of team test numbers (D-34, NFR-69).
- Secrets in tests are sentinel strings, for example `SENTINEL_OTP_PEPPER_7f3a` and `SENTINEL_TELEBIRR_KEY_91bc`. Log and response sweeps look for them (9.9).
- Time is injected (doc 8, 8.0). No test sleeps. Timers use fake time.

### 9.1.2 CI requirement (learned from the worksim repo)

The team's worksim backend CI references a `DATABASE_URL` but does not start a Postgres service. Integration tests then never touch a real database. For Meda Garage this is a **release blocker**: the CI workflow must start a Postgres 16 service, run migrations, and fail the build if the database is unreachable. Decision D-32. The CI Postgres uses the same major version as the Supabase project, with PostGIS (doc 4, 4.0.1). CI never connects to Supabase.

**This repository has the same gap today:** `.github/workflows/ci.yml` has no Postgres service and uses Node 20 (doc 10, C-08, C-09). Fix it before the first feature PR.

---

## 9.2 Environments

| Environment | Purpose                           | Data                                                | Providers                                                                                                                                                     |
| ----------- | --------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local       | Developer runs unit and API tests | Seed data, throwaway                                | Mocks                                                                                                                                                         |
| CI          | Every PR                          | Fresh Postgres per run                              | Mocks                                                                                                                                                         |
| Staging     | Demo, manual smoke, E2E nightly   | Separate Supabase project, seed data, no real users | Sandbox Telebirr (account held by the owner or the PM, D-33), real telecom SMS gateway limited to an allow-list of team test numbers (D-34), test FCM project |
| Production  | Pilot                             | Supabase production project, real data              | Real providers. Never used for automated tests.                                                                                                               |

---

## 9.3 Test file map (P1)

Test file path mirrors the source path in doc 7, 7.1 and 7.2. Only the main files are listed here. Every source file in doc 7 has a matching test file.

| Source (doc 7)                           | Test file                                       | Type                               | Functions covered (doc 8)    |
| ---------------------------------------- | ----------------------------------------------- | ---------------------------------- | ---------------------------- |
| src/services/otp.service.ts              | tests/services/otp.service.test.ts              | Unit (mocked DB, SMS)              | F-04, F-05                   |
| src/security/otp.ts                      | tests/security/otp.test.ts                      | Unit                               | F-03                         |
| src/security/password.ts                 | tests/security/password.test.ts                 | Unit                               | F-02                         |
| src/services/auth.service.ts             | tests/services/auth.service.test.ts             | Unit                               | F-06, F-07, F-08, F-11, F-12 |
| src/services/session.service.ts          | tests/services/session.service.test.ts          | Unit + integration                 | F-09, F-10                   |
| src/services/order.service.ts            | tests/services/order.service.test.ts            | Unit + integration                 | F-18, F-21                   |
| src/services/quote.service.ts            | tests/services/quote.service.test.ts            | Unit                               | F-17                         |
| src/services/stock.service.ts            | tests/services/stock.service.test.ts            | Integration (real DB, concurrency) | F-19                         |
| src/services/order-acceptance.service.ts | tests/services/order-acceptance.service.test.ts | Unit + integration                 | F-20                         |
| src/services/order-timeout.service.ts    | tests/services/order-timeout.service.test.ts    | Unit (fake clock)                  | F-22                         |
| src/webhooks/telebirr.webhook.ts         | tests/webhooks/telebirr.webhook.test.ts         | Unit + API (raw body)              | F-23, F-45                   |
| src/statemachines/*.ts                   | tests/statemachines/*.test.ts                   | Unit (table driven)                | F-24                         |
| src/services/delivery.service.ts         | tests/services/delivery.service.test.ts         | Integration (concurrency)          | F-25, F-26                   |
| src/services/delivery-code.service.ts    | tests/services/delivery-code.service.test.ts    | Unit + integration                 | F-27                         |
| src/services/cash.service.ts             | tests/services/cash.service.test.ts             | Unit                               | F-28, F-29                   |
| src/services/delivery-sync.service.ts    | tests/services/delivery-sync.service.test.ts    | Unit                               | F-30                         |
| src/services/return.service.ts           | tests/services/return.service.test.ts           | Unit                               | F-31                         |
| src/services/return-decision.service.ts  | tests/services/return-decision.service.test.ts  | Unit                               | F-32, F-33                   |
| src/services/review.service.ts           | tests/services/review.service.test.ts           | Unit                               | F-34                         |
| src/services/payout.service.ts           | tests/services/payout.service.test.ts           | Unit + integration                 | F-35, F-36                   |
| src/services/refund.service.ts           | tests/services/refund.service.test.ts           | Unit (provider mock)               | F-37                         |
| src/services/data-request.service.ts     | tests/services/data-request.service.test.ts     | Unit + job                         | F-38, F-39                   |
| src/services/import.service.ts           | tests/services/import.service.test.ts           | Unit (fixtures)                    | F-40                         |
| src/jobs/handlers/stale-stock.job.ts     | tests/jobs/handlers/stale-stock.job.test.ts     | Unit (fake clock)                  | F-41                         |
| src/services/admin.service.ts            | tests/services/admin.service.test.ts            | Unit                               | F-42                         |
| src/services/config.service.ts           | tests/services/config.service.test.ts           | Unit                               | F-43                         |
| src/services/notification.service.ts     | tests/services/notification.service.test.ts     | Unit                               | F-44                         |
| src/utils/redact.ts                      | tests/utils/redact.test.ts                      | Unit                               | F-46                         |
| src/money/*.ts                           | tests/money/*.test.ts                           | Unit (pure)                        | F-13 to F-16, refund formula |

---

## 9.4 Unit tests: money (pure, src/money)

These cases use the worked examples from doc 8 and doc 5. Any change to a formula must change these tests first.

| ID       | Function                   | Input                                | Expected          | Note                                                   |
| -------- | -------------------------- | ------------------------------------ | ----------------- | ------------------------------------------------------ |
| T-MNY-01 | computeDisplayPrice        | 294120, 20                           | 235296            | 2,352.96 ETB. Matches SRS section 8 item 7 correction. |
| T-MNY-02 | computeDisplayPrice        | 100, 0                               | 100               | No discount                                            |
| T-MNY-03 | computeDisplayPrice        | 1, 90                                | 0                 | 0.1 rounds down to 0                                   |
| T-MNY-04 | computeDisplayPrice        | 99, 50                               | 50                | 49.5 rounds half up                                    |
| T-MNY-05 | computeDisplayPrice        | 100, 91                              | throws RangeError | Max 90                                                 |
| T-MNY-06 | computeDisplayPrice        | 10.5, 10                             | throws RangeError | Not integer                                            |
| T-MNY-07 | computeDeliveryFee         | base 1000, per km 200, 0 m           | 1000              | Base only                                              |
| T-MNY-08 | computeDeliveryFee         | base 1000, per km 200, 1 m           | 1200              | ceil to next km                                        |
| T-MNY-09 | computeDeliveryFee         | base 1000, per km 200, 3,000 m       | 1600              | 1000 + 200 × 3                                         |
| T-MNY-10 | computeCommission          | 100000, 700                          | 7000              | 70 ETB                                                 |
| T-MNY-11 | computeCommission          | 100000, 0                            | 0                 | Trial                                                  |
| T-MNY-12 | computeCommission          | 100000, 3001                         | throws RangeError | Above max                                              |
| T-MNY-13 | computeGrandTotal          | 294120, 58824, 5000                  | 240296            | Doc 5 worked example                                   |
| T-MNY-14 | computeGrandTotal          | 100, 200, 0                          | throws RangeError | Negative result                                        |
| T-MNY-15 | toEtbString                | 235296                               | "2,352.96"        | Always two decimals, ETB shown in UI                   |
| T-MNY-16 | refund computeRefundAmount | items 10000, fee 500, fault merchant | 10500             | Fee refunded when fault is merchant (D-25)             |
| T-MNY-17 | refund computeRefundAmount | items 10000, fee 500, fault customer | 10000             | Fee not refunded                                       |

---

## 9.5 Unit and service tests: auth, sessions and OTP

| ID        | Function               | Case                                          | Expected                                                                     |
| --------- | ---------------------- | --------------------------------------------- | ---------------------------------------------------------------------------- |
| T-AUTH-01 | normalisePhone         | `0912 34 56 78`                               | `+251912345678`                                                              |
| T-AUTH-02 | normalisePhone         | `011 123 4567` (landline)                     | 400 INVALID_PHONE                                                            |
| T-AUTH-03 | validatePasswordPolicy | `password1`                                   | fails `common`                                                               |
| T-AUTH-04 | validatePasswordPolicy | `abcdefgh`                                    | fails `digit`                                                                |
| T-AUTH-05 | validatePasswordPolicy | 129 characters                                | fails `length`                                                               |
| T-AUTH-06 | hashOtpCode            | same code, different purpose                  | Different hashes                                                             |
| T-AUTH-07 | compareOtp             | Wrong code                                    | false, timing-safe compare used (spy on `timingSafeEqual`)                   |
| T-AUTH-08 | requestOtp             | Sixth send within 60 min                      | 429 OTP_SEND_LIMIT with Retry-After                                          |
| T-AUTH-09 | requestOtp             | `purpose=register`, existing phone            | 409 PHONE_ALREADY_REGISTERED                                                 |
| T-AUTH-10 | requestOtp             | `purpose=login`, unknown phone                | Same response shape as known phone. No SMS job.                              |
| T-AUTH-11 | requestOtp             | SMS job payload                               | Code is encrypted in payload, removed after send                             |
| T-AUTH-12 | verifyOtp              | Code right, expiry at 5 min 01 s              | 410 OTP_EXPIRED, checked before code                                         |
| T-AUTH-13 | verifyOtp              | Five wrong codes                              | Fifth returns 423 OTP_LOCKED, `lockedUntil` = now + 15 min                   |
| T-AUTH-14 | verifyOtp              | Two parallel calls with right code            | One succeeds, other 410 OTP_USED                                             |
| T-AUTH-15 | registerUser           | Consent for old policy version                | 400 CONSENT_REQUIRED                                                         |
| T-AUTH-16 | registerUser           | Role `admin_ops` in request                   | 400 ROLE_NOT_ALLOWED                                                         |
| T-AUTH-17 | registerUser           | Duplicate phone at commit (unique constraint) | 409 PHONE_ALREADY_REGISTERED                                                 |
| T-AUTH-18 | loginWithPassword      | Unknown phone                                 | 401 INVALID_CREDENTIALS, dummy hash verify runs (spy)                        |
| T-AUTH-19 | loginWithPassword      | Fifth wrong password in 15 min                | 423 ACCOUNT_LOCKED, SMS queued once                                          |
| T-AUTH-20 | loginWithPassword      | Third wrong from same IP                      | Next call needs captchaToken (428)                                           |
| T-AUTH-21 | loginWithPassword      | Suspended account, right password             | 403 ACCOUNT_SUSPENDED with reason                                            |
| T-AUTH-22 | loginWithPassword      | admin_ops role, right password                | `mfaRequired: true`, no session created                                      |
| T-AUTH-23 | loginWithPassword      | Lock expired                                  | Account unlocked on next correct sign-in                                     |
| T-AUTH-24 | rotateRefreshToken     | Valid token                                   | New pair. Old hash moved to previousTokenHash.                               |
| T-AUTH-25 | rotateRefreshToken     | Old token used again                          | 401 SESSION_REUSED, whole family revoked (all rows in family have revokedAt) |
| T-AUTH-26 | rotateRefreshToken     | Two parallel rotations                        | One succeeds, the other 401 SESSION_REUSED                                   |
| T-AUTH-27 | rotateRefreshToken     | Token past idle time (rememberMe false, 24 h) | 401 SESSION_EXPIRED                                                          |
| T-AUTH-28 | revokeSessionFamily    | logout-all                                    | All sessions of user revoked. No row deleted.                                |
| T-AUTH-29 | resetPassword          | Token used twice in parallel                  | One 200, one 410 VERIFICATION_USED                                           |
| T-AUTH-30 | resetPassword          | Success                                       | All sessions revoked with reason password_reset. SMS notice queued.          |
| T-AUTH-31 | changePhone            | Old number OTP missing and password wrong     | 401 INVALID_CREDENTIALS                                                      |
| T-AUTH-32 | changePhone            | New number held by a user in deletion grace   | 409 PHONE_ALREADY_REGISTERED                                                 |

---

## 9.6 Unit and service tests: ordering, stock and delivery

| ID       | Function                 | Case                                                                         | Expected                                                                                                                                                                                                   |
| -------- | ------------------------ | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-ORD-01 | buildQuote               | Two shops in cart                                                            | Rejected (FR-125). Cart must be one shop.                                                                                                                                                                  |
| T-ORD-02 | buildQuote               | Listing hidden since add to cart                                             | 409 ITEM_UNAVAILABLE with item id                                                                                                                                                                          |
| T-ORD-03 | buildQuote               | Price changed since add                                                      | Quote uses new price and returns `priceChanges`                                                                                                                                                            |
| T-ORD-04 | buildQuote               | Address outside zone, fulfilment delivery                                    | 422 ADDRESS_OUTSIDE_ZONE                                                                                                                                                                                   |
| T-ORD-05 | buildQuote               | Pickup selected, address outside zone                                        | Quote OK, fee 0                                                                                                                                                                                            |
| T-ORD-06 | buildQuote               | New customer, COD over new-user limit                                        | 422 COD_LIMIT_EXCEEDED                                                                                                                                                                                     |
| T-ORD-07 | buildQuote               | Invalid promo                                                                | Warning in response, quote still OK (FR-146)                                                                                                                                                               |
| T-ORD-08 | buildQuote               | Empty cart                                                                   | 422 CART_EMPTY                                                                                                                                                                                             |
| T-ORD-09 | placeOrder               | Same key, same body, second call                                             | Returns stored order, `replayed: true`                                                                                                                                                                     |
| T-ORD-10 | placeOrder               | Same key, different body                                                     | 422 IDEMPOTENCY_KEY_REUSED                                                                                                                                                                                 |
| T-ORD-11 | placeOrder               | Stock 1, two parallel orders for 1 unit                                      | One order placed. Other 422 INSUFFICIENT_STOCK. Reserved = 1.                                                                                                                                              |
| T-ORD-12 | placeOrder               | Cart version changed after quote                                             | 409 CART_CHANGED                                                                                                                                                                                           |
| T-ORD-13 | placeOrder               | Quote older than 10 minutes                                                  | 422 QUOTE_EXPIRED                                                                                                                                                                                          |
| T-ORD-14 | placeOrder               | Telebirr provider start fails or times out (D-36)                            | Order created (`awaiting_payment`), 201 with `checkoutUrl: null` and `startError`. Stock stays reserved. `POST /payments/:id/start` later works. If never paid, the expiry job cancels and releases stock. |
| T-ORD-15 | acceptOrder              | Accept after response deadline                                               | 409 RESPONSE_WINDOW_CLOSED                                                                                                                                                                                 |
| T-ORD-16 | acceptOrder              | Accept at exactly the deadline                                               | Allowed (`now > deadline` is strict)                                                                                                                                                                       |
| T-ORD-17 | acceptOrder              | Accept while timeout job runs                                                | Only one commit wins. Other sees new state.                                                                                                                                                                |
| T-ORD-18 | acceptOrder              | Staff of a different shop                                                    | 404 NOT_FOUND (existence hidden)                                                                                                                                                                           |
| T-ORD-19 | acceptOrder              | Stock unchanged after accept                                                 | reserved and quantity equal values before accept; same merchant accepts twice → 200, one history row                                                                                                       |
| T-ORD-20 | rejectOrder              | No reason                                                                    | 422 REASON_REQUIRED                                                                                                                                                                                        |
| T-ORD-21 | rejectOrder              | Paid (Telebirr) order                                                        | Items restocked (`quantity + qty`) and refund created in one transaction; COD order → reservation released                                                                                                 |
| T-ORD-22 | expireMerchantResponses  | 100 expired orders, one fails                                                | 99 cancelled, one logged, batch continues (NFR-10)                                                                                                                                                         |
| T-ORD-23 | cancelOrder              | Customer cancels accepted order                                              | 409 INVALID_STATE, message says contact support                                                                                                                                                            |
| T-ORD-24 | reserveStock             | reserved would exceed quantity                                               | 422 INSUFFICIENT_STOCK, no row changed                                                                                                                                                                     |
| T-ORD-25 | consumeStock             | Payment confirmed (D-37): Telebirr paid; COD cash recorded (rider or pickup) | quantity −qty, reserved −qty. Delivery and completion do not change stock again.                                                                                                                           |
| T-ORD-26 | stock low-stock alert    | quantity − reserved ≤ threshold                                              | One alert per day (FR-093)                                                                                                                                                                                 |
| T-ORD-27 | state machine (order)    | Every row in doc 4, 4.4                                                      | Allowed pairs pass, all others fail                                                                                                                                                                        |
| T-ORD-28 | state machine (delivery) | `delivered → picked_up`                                                      | Rejected (no going back, FR-165)                                                                                                                                                                           |
| T-ORD-29 | buildQuote               | Valid promo                                                                  | Grand total = items − discount − promo + fee; commission on pre-promo amount (D-47)                                                                                                                        |
| T-ORD-30 | placeOrder               | Promo per-user limit hit by two parallel orders                              | One redemption only                                                                                                                                                                                        |
| T-ORD-31 | consumeStock             | Listing with variants                                                        | Stock changes on the variant row only; listing total stays the sum                                                                                                                                         |

| ID       | Function            | Case                                          | Expected                                   |
| -------- | ------------------- | --------------------------------------------- | ------------------------------------------ |
| T-DEL-01 | acceptDeliveryOffer | Two riders accept same second                 | One assigned. Other 409 ALREADY_TAKEN.     |
| T-DEL-02 | acceptDeliveryOffer | Offer expired                                 | 410 OFFER_EXPIRED                          |
| T-DEL-03 | acceptDeliveryOffer | Rider cash over limit                         | 403 CASH_LIMIT_REACHED                     |
| T-DEL-04 | advanceDeliveryStep | Skip from assigned to arrived_buyer           | 409 INVALID_STEP with expected step        |
| T-DEL-05 | advanceDeliveryStep | picked_up without hand-over                   | 409 HANDOVER_NOT_CONFIRMED                 |
| T-DEL-06 | advanceDeliveryStep | Same clientEventId sent twice                 | Second returns current state, no new event |
| T-DEL-07 | confirmDeliveryCode | Wrong code 4 times                            | 401 INVALID_CODE, attempts left shown      |
| T-DEL-08 | confirmDeliveryCode | Fifth wrong                                   | 423 DELIVERY_CODE_LOCKED, Ops alert queued |
| T-DEL-09 | confirmDeliveryCode | Code right after 4 wrong                      | Delivered. attempts reset to 0.            |
| T-DEL-10 | confirmDeliveryCode | Code never appears in any response or log     | Log and response sweep (9.9)               |
| T-DEL-11 | recordCashCollected | Mismatch without reason                       | 422 REASON_REQUIRED                        |
| T-DEL-12 | recordCashCollected | Second record for same order                  | 409 INVALID_STATE                          |
| T-DEL-13 | processOfflineQueue | Events out of order by clientOccurredAt       | Applied in time order                      |
| T-DEL-14 | processOfflineQueue | Step event after rejected step, same delivery | Later events rejected with INVALID_STEP    |
| T-DEL-15 | processOfflineQueue | 201 events in one call                        | 400 (max 200)                              |
| T-DEL-16 | dispatch escalation | Order without rider after 5 min               | Escalation queued (FR-175)                 |
| T-DEL-17 | rider location      | Rider offline                                 | Location not stored after offline (NFR-36) |

---

## 9.7 Unit and service tests: returns, reviews, money settlement, data, import, admin

| ID       | Function                 | Case                                          | Expected                                                                                                  |
| -------- | ------------------------ | --------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| T-RET-01 | createReturn             | 24 h 00 m 01 s after delivery                 | 422 RETURN_WINDOW_CLOSED                                                                                  |
| T-RET-02 | createReturn             | Exactly at window end                         | Allowed                                                                                                   |
| T-RET-03 | createReturn             | Second return for same order                  | 409 CONFLICT                                                                                              |
| T-RET-04 | createReturn             | Photo not ready                               | 422 UPLOAD_NOT_READY                                                                                      |
| T-RET-05 | decideReturn             | Reason under 10 characters                    | 422 REASON_REQUIRED                                                                                       |
| T-RET-06 | decideReturn             | Refund above paid amount                      | Rejected (DB-13)                                                                                          |
| T-RET-07 | dispute                  | Second dispute on same return                 | 409 CONFLICT                                                                                              |
| T-REV-01 | submitReview             | Order not completed                           | 409 INVALID_STATE                                                                                         |
| T-REV-02 | submitReview             | Comment with phone number                     | status held, not published                                                                                |
| T-REV-03 | submitReview             | Edit after 24 h                               | 409 INVALID_STATE                                                                                         |
| T-REV-04 | ratingAvg                | Shop with 4 reviews                           | Shows "New", not a score (FR-194)                                                                         |
| T-REV-05 | report                   | Third independent wrong-part report           | Listing auto-hidden pending review (FR-198)                                                               |
| T-PAY-01 | buildPayoutBatch         | Order completed after period end              | Goes to next batch                                                                                        |
| T-PAY-02 | buildPayoutBatch         | Net below minimum                             | Payout `carried_forward`, not exported; next batch adds the amount; merchant notified once (FR-291, D-26) |
| T-PAY-03 | buildPayoutBatch         | Shop in payout hold                           | Included in batch, export skips it                                                                        |
| T-PAY-04 | approvePayoutBatch       | Same person as creator, above limit           | 403 FOUR_EYES_REQUIRED                                                                                    |
| T-PAY-05 | retryRefund              | Provider timeout, then status shows succeeded | No second refund (checked first)                                                                          |
| T-PAY-06 | retryRefund              | Third failure                                 | status exception, Finance alert                                                                           |
| T-PAY-07 | ledger check             | Entry group out of balance                    | Daily job fails loudly (NFR-14)                                                                           |
| T-DAT-01 | requestDataExport        | Second export while one is open               | 409 CONFLICT                                                                                              |
| T-DAT-02 | export content           | Staff notes and audit data about user         | Not included                                                                                              |
| T-DAT-03 | runDeletionJob           | Open dispute                                  | Deletion stays blocked with the list (FR-047)                                                             |
| T-DAT-04 | runDeletionJob           | Legal hold                                    | Stops before anonymising (FR-260)                                                                         |
| T-DAT-05 | requestAccountDeletion   | Sign-in during grace                          | Request cancelled (FR-045)                                                                                |
| T-IMP-01 | bulkImportListings       | 2,001 rows                                    | 422 IMPORT_TOO_LARGE                                                                                      |
| T-IMP-02 | bulkImportListings       | Row with price 0                              | Row error listed, other rows imported                                                                     |
| T-IMP-03 | bulkImportListings       | Same file twice                               | Second run updates, no duplicates (FR-089)                                                                |
| T-IMP-04 | bulkImportListings       | File is XLSX renamed to .csv                  | 422 INVALID_FILE_TYPE (content check)                                                                     |
| T-IMP-05 | bulkImportListings       | Missing column                                | 400 MISSING_COLUMNS                                                                                       |
| T-ADM-01 | applyAdminUserAction     | Admin acts on super_admin                     | 403 FORBIDDEN                                                                                             |
| T-ADM-02 | applyAdminUserAction     | Reason under 10 characters                    | 422 REASON_REQUIRED                                                                                       |
| T-ADM-03 | applyAdminUserAction     | Suspend                                       | Sessions revoked within the request (FR-036), open orders to Ops                                          |
| T-CFG-01 | publishConfigVersion     | effectiveAt in the past                       | 422 VALIDATION_FAILED                                                                                     |
| T-CFG-02 | publishConfigVersion     | Commission by admin_ops                       | 403 FORBIDDEN (Super admin only, FR-214)                                                                  |
| T-CFG-03 | publishConfigVersion     | Order created before config change            | Commission stays at version stored on order (FR-215)                                                      |
| T-NOT-01 | enqueueNotification      | Same dedupeKey twice                          | One item                                                                                                  |
| T-NOT-02 | category security        | User turns off security alerts                | Preference ignored, alert still sent (FR-055)                                                             |
| T-NOT-03 | delivery code template   | Scan all notification templates               | Delivery code appears only in the buyer's own screen, never in push or SMS body (FR-204)                  |
| T-NOT-04 | sendCriticalNotification | Push opened within 60 s                       | No SMS (FR-203)                                                                                           |
| T-NOT-05 | sendCriticalNotification | Push not delivered in 60 s                    | SMS sent                                                                                                  |

---

## 9.8 Endpoint gate matrix (API tests)

Every route in doc 5, 5.2 is tested for: no session, wrong role, missing MFA (staff), not owner, and the happy path. The table below groups them. The full table is generated from doc 5 (one row per endpoint) and checked in CI, so a route missing from the test fails the build.

| Group                            | No session                                  | Wrong role                           | Missing MFA (staff)                        | Not owner                                             | Status on wrong resource    |
| -------------------------------- | ------------------------------------------- | ------------------------------------ | ------------------------------------------ | ----------------------------------------------------- | --------------------------- |
| Auth (5.2.1)                     | 401 where a session is required             | —                                    | 403 MFA_REQUIRED on staff TOTP-only routes | —                                                     | —                           |
| Users (5.2.2)                    | 401                                         | —                                    | —                                          | 404 for another user's address, vehicle, data request | 404                         |
| Merchant shop (5.2.3)            | 401                                         | 403 for customer                     | 403 for admin routes                       | 404 for another shop                                  | 404                         |
| Listings (5.2.4)                 | 401                                         | 403 for customer                     | 403 for admin routes                       | 404 for another shop's listing                        | 404                         |
| Public search (5.2.5)            | Allowed                                     | —                                    | —                                          | —                                                     | 404 for suspended shop item |
| Cart and customer orders (5.2.6) | 401                                         | 403 for merchant                     | —                                          | 404 for another customer's order                      | 404                         |
| Merchant orders (5.2.7)          | 401                                         | 403 for rider                        | —                                          | 404 for another shop's order                          | 404                         |
| Rider (5.2.8)                    | 401                                         | 403 for customer                     | —                                          | 404 for another rider's delivery                      | 404                         |
| Dispatch (5.2.9)                 | 401                                         | 403 for merchant                     | 403 without MFA                            | —                                                     | —                           |
| Returns (5.2.10)                 | 401                                         | 403 for rider                        | 403 on admin routes without MFA            | 404 for another customer's return                     | 404                         |
| Notifications (5.2.11)           | 401                                         | —                                    | —                                          | 404 for another user's notification                   | 404                         |
| Finance (5.2.12)                 | 401                                         | 403 for customer or merchant         | 403 without MFA                            | Four-eyes checked (403 FOUR_EYES_REQUIRED)            | —                           |
| Admin (5.2.13)                   | 401                                         | 403 for finance on admin-only routes | 403 without MFA                            | —                                                     | 404                         |
| Call center (5.2.14)             | 401                                         | 403 for merchant                     | 403 without MFA                            | Masked phone in every response (FR-223)               | —                           |
| Webhooks (5.2.15)                | Signature required (401)                    | —                                    | —                                          | —                                                     | —                           |
| P2 paths (5.2.16)                | 404 FEATURE_NOT_AVAILABLE while flag is off | —                                    | —                                          | —                                                     | —                           |

Rules tested for every resource type (NFR-21, checklist 2.2): a user with a valid session who is not the owner, or who is in another shop, gets the same 404 as for a missing id. This stops the attacker learning whether an id exists.

---

## 9.9 Security tests

| ID       | What                            | How                                                                               | Expected                                                                          |
| -------- | ------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| T-SEC-01 | IDOR across resources           | For each resource type in doc 4, user B calls user A's id on read, update, cancel | 404 on every call                                                                 |
| T-SEC-02 | Privilege escalation at sign-up | role admin_ops in register body                                                   | 400 ROLE_NOT_ALLOWED                                                              |
| T-SEC-03 | Role change applied             | admin changes a role; old token used                                              | New role applies within 60 s (FR-035)                                             |
| T-SEC-04 | Account suspended in session    | Suspend user; call API with valid token                                           | Refused within 60 s, reason shown (FR-036)                                        |
| T-SEC-05 | Refresh reuse                   | Replay old refresh token                                                          | Family revoked (T-AUTH-25)                                                        |
| T-SEC-06 | Cookie flags (web)              | Inspect Set-Cookie                                                                | HttpOnly, Secure, SameSite=Strict                                                 |
| T-SEC-07 | CORS                            | Request from unlisted origin                                                      | No Access-Control-Allow-Origin. Never `*` with credentials.                       |
| T-SEC-08 | Secrets in responses            | Sentinel secrets seeded; sweep all JSON responses for every endpoint              | Sentinels absent                                                                  |
| T-SEC-09 | Secrets in logs                 | Full user journey; capture logs                                                   | No password, token, OTP, delivery code, full phone number                         |
| T-SEC-10 | Provider errors                 | Each provider mock throws error containing sentinel key                           | Client sees generic 502/503. Key absent from response and logs.                   |
| T-SEC-11 | Database errors                 | Force Prisma error                                                                | No SQL text in response                                                           |
| T-SEC-12 | Stack traces                    | Force unhandled error                                                             | 500 INTERNAL_ERROR, no stack                                                      |
| T-SEC-13 | Webhook signature               | Unsigned, wrong-signed, valid body re-serialised                                  | 401, 401, 401 for re-serialised body                                              |
| T-SEC-14 | Webhook replay                  | Same signed event twice                                                           | Second returns duplicate, no second change (dedupe by event id, not by timestamp) |
| T-SEC-15 | Upload content check            | `.jpg` extension, PDF bytes                                                       | Rejected by magic bytes (FR-238)                                                  |
| T-SEC-16 | Upload EXIF                     | Photo with GPS data                                                               | GPS removed (FR-245)                                                              |
| T-SEC-17 | Virus scan                      | Scanner mock returns infected                                                     | Upload status rejected, not ready                                                 |
| T-SEC-18 | Private file access             | Licence URL after 15 min                                                          | Expired (FR-247)                                                                  |
| T-SEC-19 | Rate limits                     | Repeat OTP send, bad password, order creation                                     | 429 / 423 with Retry-After (doc 5, 5.4)                                           |
| T-SEC-20 | Idempotency                     | Same key from two users                                                           | Keys scoped to user, no cross-user replay                                         |
| T-SEC-21 | SQL injection                   | Search input with SQL fragments                                                   | Parameterised, no error, no change                                                |
| T-SEC-22 | XSS in review                   | `<script>` in comment                                                             | Stored escaped, shown as text in web                                              |
| T-SEC-23 | Mass assignment                 | Extra fields in PATCH (role, status, price on order)                              | Ignored or 400                                                                    |
| T-SEC-24 | Money tampering                 | Client sends total of 1 ETB in place of server total                              | Server total used, no error leak                                                  |
| T-SEC-25 | Mobile storage                  | Inspect app storage                                                               | Tokens only in Keychain/Keystore (NFR-31)                                         |
| T-SEC-26 | Secret scan                     | CI scan of repo and bundle                                                        | No secret pattern (NFR-24)                                                        |
| T-SEC-27 | Dependency scan                 | CI                                                                                | No critical open, high within 30 days (NFR-28)                                    |
| T-SEC-28 | Staff access                    | Staff tool called without MFA                                                     | 403 MFA_REQUIRED (NFR-32)                                                         |
| T-SEC-29 | Audit log                       | Admin unlock, refund, config change                                               | AuditLog row with before and after (FR-217)                                       |
| T-SEC-30 | AuditLog immutability           | UPDATE and DELETE by app role                                                     | Permission denied (DB-11)                                                         |
| T-SEC-31 | Cookie policy and CSP (web)     | Load admin page                                                                   | CSP header present (NFR-25)                                                       |
| T-SEC-32 | Timing of login                 | Unknown vs wrong password                                                         | Similar response time (dummy hash)                                                |

---

## 9.10 Database constraint tests (integration, real Postgres)

These run against a migrated test database. Mocked Prisma cannot prove them (doc 9, 9.1).

| ID      | Constraint (doc 4, 4.5)                        | Test                                                       | Expected                                             |
| ------- | ---------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------- |
| T-DB-01 | DB-01 one current delivery per rider           | Two deliveries set to the same rider's `currentDeliveryId` | Second rejected                                      |
| T-DB-02 | DB-02 one delivery per order                   | Second delivery on same order                              | Rejected                                             |
| T-DB-03 | DB-03 one paid payment per order               | Two paid rows                                              | Second rejected                                      |
| T-DB-04 | DB-04 idempotency key per customer             | Same key twice, same customer                              | Rejected at DB level                                 |
| T-DB-05 | DB-05 grand total formula                      | Insert order where grand ≠ items − discount + fee          | Rejected                                             |
| T-DB-06 | DB-06 stock never negative                     | quantity −1; reserved > quantity                           | Both rejected                                        |
| T-DB-07 | DB-07 unique listing per shop, part, condition | Duplicate active listing                                   | Rejected. Archived duplicate allowed.                |
| T-DB-08 | DB-08 one review per order and direction       | Second review                                              | Rejected. Rating 0 and 6 rejected.                   |
| T-DB-09 | DB-09 one open shift per rider                 | Two open shifts                                            | Rejected                                             |
| T-DB-10 | DB-10 one active role per user                 | Duplicate active role                                      | Rejected                                             |
| T-DB-11 | DB-11 AuditLog insert-only                     | UPDATE as app role                                         | Permission denied                                    |
| T-DB-12 | DB-12 ledger balances                          | Group with unequal debit and credit committed              | Check fails (deferred constraint or daily job)       |
| T-DB-13 | DB-13 refund ≤ payment                         | Refund above paid                                          | Rejected                                             |
| T-DB-14 | DB-14 cash mismatch needs reason               | Mismatch with null reason                                  | Rejected                                             |
| T-DB-15 | DB-15 shop hours                               | closes before opens, not 24h                               | Rejected                                             |
| T-DB-16 | DB-16 one default address                      | Two defaults                                               | Rejected                                             |
| T-DB-17 | DB-17 social account unique                    | Same provider id twice                                     | Rejected                                             |
| T-DB-18 | DB-18 payment event replay                     | Same provider event id                                     | Second rejected                                      |
| T-DB-19 | DB-19 notification dedupe                      | Same dedupeKey for user                                    | Rejected                                             |
| T-DB-20 | DB-20 no hard delete                           | DELETE on Order, Payment, LedgerEntry                      | Rejected                                             |
| T-DB-21 | DB-21 user delete restricted                   | DELETE User with orders                                    | Rejected (RESTRICT)                                  |
| T-DB-22 | Migration                                      | Run all migrations on seed copy; roll forward              | Pass. Row counts unchanged.                          |
| T-DB-23 | Phase 2 tables absent                          | Schema in P1 build                                         | No ServiceProvider, Booking, EscrowHold tables exist |

---

## 9.11 API integration and concurrency tests

| ID       | Flow                                              | Expected                                                                        |
| -------- | ------------------------------------------------- | ------------------------------------------------------------------------------- |
| T-API-01 | Register → login → refresh → logout               | Each step correct envelope. Cookies set for web. Bearer for mobile.             |
| T-API-02 | Cart → quote → place order (COD)                  | Order placed. Stock reserved. Merchant notified (job).                          |
| T-API-03 | Place order (Telebirr) → provider webhook success | Order placed. Stock still reserved.                                             |
| T-API-04 | Telebirr webhook success after cancel             | Automatic refund created (SC-25)                                                |
| T-API-05 | Double tap on place order (10 parallel)           | One order. The other nine get the replayed response.                            |
| T-API-06 | Merchant accept and customer cancel in parallel   | One wins. Other gets 409 with current state (SC-28).                            |
| T-API-07 | Two riders accept same offer                      | One 200, one 409 (SC-29)                                                        |
| T-API-08 | Rider offline events, reconnect                   | Applied in order, responses per event (SC-30)                                   |
| T-API-09 | Full delivery with COD                            | Delivered, cash recorded, ledger balanced, payout after completion              |
| T-API-10 | Return inside window, approved refund             | Refund created, ledger adjusted, payout adjusted (UC-10)                        |
| T-API-11 | Bulk import 2,000 rows                            | Completes under 60 s, progress updates (NFR-05)                                 |
| T-API-12 | Search with cursor after items removed            | No duplicate, no skip (SC-17)                                                   |
| T-API-13 | Expire merchant response (fake clock)             | Order cancelled, refund, merchant missed count (SC-26)                          |
| T-API-14 | Maintenance mode on                               | 503 with message, apps show maintenance (SC-47)                                 |
| T-API-15 | App version below minimum                         | 426 APP_UPDATE_REQUIRED                                                         |
| T-API-16 | Terms version changed with open order             | New action needs re-accept (403 CONSENT_REQUIRED); open order continues (SC-50) |

---

## 9.12 End-to-end journeys (P1)

| ID     | Journey                                        | Client                        | Steps (short)                                                                 | Pass condition                  |
| ------ | ---------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------- | ------------------------------- |
| E2E-01 | Customer sign-up and first order (COD)         | Mobile                        | OTP, role, password, consents, search, add to cart, checkout COD, place order | Order Placed. Merchant sees it. |
| E2E-02 | Customer sign-up and order (Telebirr, sandbox) | Mobile                        | As E2E-01, pay with sandbox, return to app                                    | Paid state shown. Order Placed. |
| E2E-03 | Merchant onboarding to approval                | Mobile + Admin web            | Supplier wizard 3 steps (D-39), submit, admin approve                         | Shop Verified. Trial shown.     |
| E2E-04 | Merchant accepts and hands over                | Mobile (merchant)             | New order, accept, handed over, rider code                                    | Order Accepted then Picked up.  |
| E2E-05 | Rider delivers with code                       | Mobile (rider)                | Offer accept, arrive shop, pick up, code, cash                                | Delivered, cash recorded.       |
| E2E-06 | Return and refund                              | Mobile (customer) + Admin web | Return request, merchant respond, admin refund                                | Refund and ledger shown.        |
| E2E-07 | Finance payout batch with four-eyes            | Admin web (two accounts)      | Create batch, second approves, export, mark paid                              | Payout marked paid.             |
| E2E-08 | Call-center assisted order                     | Admin web (call center)       | Find caller, create light profile, order, SMS sent                            | Order flagged assisted.         |

Each journey also runs its failure variants in the component and API tests above (for example SC-23, SC-29, SC-31).

---

## 9.13 Screen state tests (web and mobile)

Every screen in doc 6, 6.4 has a test for each state in doc 6, 6.3 that applies to it. The rule is checked in CI: a screen with no state tests fails the build.

| ID      | Screen group                  | States tested                                                                                                                                           |
| ------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-UI-01 | Sign-in, OTP, register        | Loading, field error, locked (423), CAPTCHA (428), suspended, offline, expired OTP, wrong OTP                                                           |
| T-UI-02 | Home, search                  | Skeleton, empty results with suggestions (FR-115), offline cached, error with retry                                                                     |
| T-UI-03 | Product, cart, checkout       | Out of stock, option not chosen, price changed (SC-19), cart changed, outside zone (SC-35), session expired (SC-01), network lost during submit (SC-23) |
| T-UI-04 | Orders, receipt               | Empty, pending payment, cancelled, delivered                                                                                                            |
| T-UI-05 | Merchant dashboard, New Order | Pending verification, shop closed, countdown checkpoints (NFR-47), reject needs reason                                                                  |
| T-UI-06 | Listings, bulk import         | Partial success (SC-12), import too large, stale listing prompt                                                                                         |
| T-UI-07 | Rider job                     | Offline queue tag, code locked, unreachable after 10 min and 3 calls                                                                                    |
| T-UI-08 | Admin tables                  | Empty, access denied, cursor end, sort and filter                                                                                                       |
| T-UI-09 | Upload control                | Progress, cancel, retry, interrupted and resumed (SC-21), file too large (SC-22)                                                                        |
| T-UI-10 | Every page                    | Maintenance, update-required, not-found (SC-15)                                                                                                         |

Accessibility checks on every screen: contrast (NFR-41, axe on web, scanner on Android), 48 dp touch targets, 200 percent text scale without clipping (NFR-43, Amharic included), labels on icon controls (NFR-44), text plus icon for status (NFR-45), focus to first error (NFR-46).

---

## 9.14 SRS scenario tests (SC-01 to SC-50)

Each scenario from SRS section 5 maps to at least one test. "Test ID" is the ID of the main test in this doc.

| SC    | Scenario                                              | Level               | Test ID                                               |
| ----- | ----------------------------------------------------- | ------------------- | ----------------------------------------------------- |
| SC-01 | Token expires during checkout or form                 | Component + API     | T-UI-03, T-AUTH-24                                    |
| SC-02 | Back after logout shows no private screen             | E2E (web)           | E2E-01 variant (sign out, then back)                  |
| SC-03 | Account suspended while signed in                     | API                 | T-SEC-04                                              |
| SC-04 | Role changed during session                           | API                 | T-SEC-03                                              |
| SC-05 | SIM reassigned, payout change needs password or staff | Service             | T-AUTH-31, T-REC-01, T-REC-02                         |
| SC-06 | OTP never arrives, voice option                       | Service + component | T-AUTH-10, T-UI-01                                    |
| SC-07 | OTP expired or reused                                 | Service             | T-AUTH-12, T-AUTH-14                                  |
| SC-08 | Register same phone again                             | Service             | T-AUTH-09                                             |
| SC-09 | Google then phone, no silent merge                    | Service             | T-SOC-01, T-SOC-02                                    |
| SC-10 | App uninstalled, orders open, SMS still sent          | Service             | T-NOT-05                                              |
| SC-11 | Reset link used twice                                 | Service             | T-AUTH-29                                             |
| SC-12 | Bulk file with bad rows                               | Service             | T-IMP-02                                              |
| SC-13 | Same file twice                                       | Service             | T-IMP-03                                              |
| SC-14 | Stock not updated, reminder then hide                 | Job                 | F-41 tests (stale-stock.job)                          |
| SC-15 | Listing removed while in cart                         | Service + component | T-ORD-02, T-UI-10                                     |
| SC-16 | Search returns nothing                                | Component           | T-UI-02                                               |
| SC-17 | Pagination after removal                              | API                 | T-API-12                                              |
| SC-18 | Fitment missing, no badge                             | Service             | T-SRCH-03                                             |
| SC-19 | Price changes before paying                           | Service             | T-ORD-03                                              |
| SC-20 | Discount arithmetic mismatch                          | Unit                | T-MNY-01                                              |
| SC-21 | Upload interrupted                                    | Component           | T-UI-09                                               |
| SC-22 | File too large or wrong type                          | Unit + component    | T-SEC-15, T-UI-09                                     |
| SC-23 | Double tap, refresh, network drop at checkout         | API                 | T-API-05, T-ORD-09                                    |
| SC-24 | Telebirr success, app closed                          | Webhook             | T-API-03                                              |
| SC-25 | Telebirr pending long time                            | Job + webhook       | T-API-04, T-ORD-14, T-WH-03                           |
| SC-26 | Merchant does not respond                             | Job                 | T-API-13, T-ORD-22                                    |
| SC-27 | Last unit, two buyers                                 | Integration         | T-ORD-11                                              |
| SC-28 | Cancel while merchant accepts                         | API                 | T-API-06                                              |
| SC-29 | Two riders accept                                     | API                 | T-API-07, T-DEL-01                                    |
| SC-30 | Rider connection lost                                 | Service             | T-API-08, T-DEL-13                                    |
| SC-31 | Wrong delivery code                                   | Service             | T-DEL-07, T-DEL-08                                    |
| SC-32 | Buyer unreachable                                     | Service             | T-DEL-16 variant (unreachable flow in delivery tests) |
| SC-33 | Cash differs from total                               | Service             | T-DEL-11                                              |
| SC-34 | Rider holds too much cash                             | Service             | T-DEL-03                                              |
| SC-35 | Address outside zones                                 | Service             | T-ORD-04, T-ORD-05                                    |
| SC-36 | Merchant closes after accept                          | Service             | T-ORD-32                                              |
| SC-37 | Part damaged on the way                               | Service             | T-DEL-18                                              |
| SC-38 | Return after window                                   | Service             | T-RET-01                                              |
| SC-39 | Refund fails at provider                              | Service             | T-PAY-05, T-PAY-06                                    |
| SC-40 | 23:50 order and Today stats                           | Unit (time)         | T-NFR-03                                              |
| SC-41 | Two admins edit same record                           | Integration         | T-API-17                                              |
| SC-42 | Fee edit with orders in flight                        | Service             | T-CFG-03                                              |
| SC-43 | Merchant deleted with balance                         | Service             | T-DAT-06                                              |
| SC-44 | Agent order for registered number                     | Service             | T-AGT-01                                              |
| SC-45 | Push and SMS both fail                                | Job                 | T-NOT-05 variant with both channels failing           |
| SC-46 | SMS gateway down                                      | Integration         | T-NOT-10                                              |
| SC-47 | Maintenance window                                    | API                 | T-API-14                                              |
| SC-48 | Storage quota reached                                 | Service             | T-UPL-04                                              |
| SC-49 | Deletion with open orders                             | Service             | T-DAT-03                                              |
| SC-50 | Terms change with open order                          | API                 | T-API-16                                              |

---

## 9.14a New SC test IDs (added in v1.1)

| ID        | Function                | Case                                                        | Expected                                                             |
| --------- | ----------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------- |
| T-REC-01  | recycled phone (FR-289) | New owner registers a number that belongs to an old account | Old account set `frozen`, not handed over; staff review task created |
| T-REC-02  | payout account change   | Changed with OTP only, no password                          | Refused; needs password or staff (SC-05)                             |
| T-SOC-01  | socialSignIn            | Google email equals an existing phone account's email       | No silent link; sign-up token returned (SC-09)                       |
| T-SOC-02  | completeSocialSignUp    | Phone already registered                                    | 409 PHONE_ALREADY_REGISTERED, user told to sign in and link          |
| T-SRCH-03 | search                  | Part with no fitment data, vehicle filter on                | No "fits" badge, shown as "Fitment not confirmed" (SC-18)            |
| T-ORD-32  | order after shop closes | Shop closes after accept                                    | Accepted orders continue; new orders blocked (SC-36)                 |
| T-DEL-18  | rider issue             | Rider reports damage at pickup                              | RiderIssue created, Ops alerted, order not marked picked up (SC-37)  |
| T-API-17  | optimistic lock         | Two admins PATCH the same record with the same version      | One 200, one 409 CHANGED_BY_OTHER (SC-41)                            |
| T-DAT-06  | deletion with balance   | Merchant with unpaid payout asks to delete                  | Blocked with the list (SC-43)                                        |
| T-AGT-01  | assisted order          | Agent uses a phone that has an account                      | Order linked only after the owner's OTP; no account takeover (SC-44) |
| T-NOT-10  | SMS failover            | Primary gateway returns 5xx                                 | Secondary used; one SMS only (SC-46)                                 |

---

## 9.15 Non-functional verification (NFR) tests

| ID       | NFR    | Test                                                                                  | Pass condition                                                              |
| -------- | ------ | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| T-NFR-01 | NFR-01 | k6 search on 50,000 listings, 4G profile                                              | p95 under 2 s                                                               |
| T-NFR-02 | NFR-02 | k6 read and write endpoints                                                           | Reads p95 under 300 ms, writes under 800 ms                                 |
| T-NFR-03 | NFR-16 | Time zone tests: order at 23:50 Addis, daily stats                                    | Counted on Addis day                                                        |
| T-NFR-04 | NFR-03 | Device lab, 2 GB Android 8                                                            | Cold start under 4 s                                                        |
| T-NFR-05 | NFR-04 | Build check                                                                           | Buyer and merchant app under 40 MB. Session under 3 MB.                     |
| T-NFR-06 | NFR-07 | Restore drill (run by the PM, D-35): Supabase backup restored into a separate project | Restored in under 4 h, data within 24 h of backup                           |
| T-NFR-07 | NFR-08 | Fault injection: SMS primary down, maps down, Telebirr down                           | Failover, manual address, COD-only message                                  |
| T-NFR-08 | NFR-09 | Restart during order timer                                                            | Timer still fires after restart                                             |
| T-NFR-09 | NFR-11 | Load at 10 times pilot volume                                                         | No redesign needed. Horizontal scaling holds.                               |
| T-NFR-10 | NFR-15 | Concurrency suite (T-ORD-11, T-DEL-01)                                                | Pass with 50 parallel requests                                              |
| T-NFR-11 | NFR-17 | TLS scan                                                                              | TLS 1.2+, HSTS, no cleartext endpoint                                       |
| T-NFR-12 | NFR-35 | Hosting region check                                                                  | Matches legal sign-off (D-7)                                                |
| T-NFR-13 | NFR-38 | Retention job on seeded old data                                                      | Rows removed or de-identified per table in doc 4, 4.7                       |
| T-NFR-14 | NFR-64 | Coverage report                                                                       | Orders, payments, payouts at least 80 percent. Overall at least 60 percent. |
| T-NFR-15 | NFR-22 | ASVS Level 2 checklist, OWASP Top 10 review                                           | Documented, no open critical                                                |
| T-NFR-16 | NFR-29 | Penetration test before pilot (organised by the PM, D-35)                             | Zero critical or high open at pilot start                                   |
| T-NFR-17 | NFR-58 | Throttled network at 3G profile                                                       | Retry works, no duplicate writes                                            |
| T-NFR-18 | NFR-61 | Crash-free sessions in pilot                                                          | At least 98 percent                                                         |
| T-NFR-19 | NFR-68 | Billing alerts                                                                        | Alert at 80 percent of monthly budget                                       |

---

## 9.16 Phase 2 test placeholders (not run in P1 CI)

| ID        | Area                      | Planned test (skipped in P1)                                                                     |
| --------- | ------------------------- | ------------------------------------------------------------------------------------------------ |
| T-P2-01   | Booking slot              | Two parallel bookings for one slot: one 201, one 409 SLOT_TAKEN (F-P2-01)                        |
| T-P2-02   | Booking timeout           | Provider does not respond: booking expired, slot released (F-P2-03)                              |
| T-P2-03   | Capacity                  | Provider at `capacityPerDay` cannot take more (FR-268)                                           |
| T-P2-04   | Booking review            | Review refused before completed booking (FR-270)                                                 |
| T-P2-05   | Escrow hold and release   | Buyer confirms: release. No confirm: auto-release after period. Dispute: hold (F-P2-04, F-P2-05) |
| T-P2-06   | Warranty claim            | Claim outside period refused. Claim with evidence accepted (F-P2-06)                             |
| T-P2-07   | Installer fee             | Quote includes fee, total unchanged for P1 callers (F-P2-07)                                     |
| T-P2-08   | Fleet                     | Approval rules, bulk pricing, invoices (FR-278)                                                  |
| E2E-P2-01 | Garage booking end to end | Customer books, provider accepts, completes, reviews                                             |
| E2E-P2-02 | Escrow order              | Pay, hold, delivery confirm, release                                                             |
| E2E-P2-03 | Fleet bulk order          | Company account, approvals, invoice                                                              |

Feature flag test: with a P2 flag off, every P2 route returns 404 FEATURE_NOT_AVAILABLE and P2 tiles are not shown (FR-231). This test runs in P1 CI, because it protects the P1 release.

---

## 9.17 Mutation spot-checks

Break the code as described. The named tests must fail. This shows the tests check real logic.

| Break this                                                          | These tests must fail               |
| ------------------------------------------------------------------- | ----------------------------------- |
| Change `computeDisplayPrice` rounding from half up to floor         | T-MNY-04, T-MNY-01                  |
| Change `computeGrandTotal` to ignore discount                       | T-MNY-13, T-ORD-19                  |
| Read total from request body instead of server                      | T-SEC-24                            |
| Make `reserveStock` read then update (no conditional update)        | T-ORD-11, T-NFR-10                  |
| Accept order increments `reservedQuantity` again                    | T-ORD-19, T-ORD-11                  |
| Allow `delivered → picked_up` in state machine                      | T-ORD-28, T-DEL-04                  |
| Remove `status = 'placed'` check in acceptOrder                     | T-ORD-15 variant, state tests       |
| Use `>=` instead of `>` for response deadline                       | T-ORD-16                            |
| Parse JSON before verifying telebirr signature                      | T-SEC-13 (re-serialised body)       |
| Store OTP code in plain text                                        | T-AUTH-06 and log/DB sweep T-SEC-09 |
| Skip refresh family revoke on reuse                                 | T-AUTH-25, T-SEC-05                 |
| Return delivery code in order detail to rider                       | T-DEL-10, T-SEC-08                  |
| Remove the userId condition from order lookup                       | T-SEC-01                            |
| Allow admin_ops to change commission                                | T-CFG-02                            |
| Let merchant accept in another shop                                 | T-ORD-18                            |
| Remove lock after 5 wrong OTP                                       | T-AUTH-13                           |
| Send delivery code in push body                                     | T-NOT-03                            |
| Log full phone number                                               | T-SEC-09                            |
| Make `handleTelebirrCallback` update payment before signature check | T-SEC-13                            |
| Drop idempotency check on POST /orders                              | T-ORD-09, T-API-05                  |

---

## 9.18 Coverage honesty check (PR steward, at review)

Do not trust the green check alone. For every PR that touches money, stock, state, security or permissions, the reviewer confirms:

- [ ] At least one test fails if the logic is wrong (run one mutation from 9.17 where it applies).
- [ ] Error and edge cases from doc 8 (throws and edge cases) have a test, not only the happy path.
- [ ] No test asserts a hard-coded mock return that would pass whatever the code does. Mock calls are checked for arguments and database writes.
- [ ] DB constraints (DB-01 to DB-21) are proven only by 9.10 integration tests, never by mocked Prisma.
- [ ] Time uses the injected clock or fake timers. No real sleeps.
- [ ] Every external provider mock has a timeout, 4xx or 5xx, and malformed output case.
- [ ] Open-decision values (D-items) come from config, not hard-coded numbers in tests.
- [ ] Secrets in tests are sentinel strings, so the sweeps can detect leaks.
- [ ] The test file path mirrors the source file (doc 7, 7.4).
- [ ] No P2 path was built without its P2 gate.

---

## 9.19 Out of scope for automated tests (manual or other)

| Item                                                                 | How it is covered                                                       | Why not automated                              |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------- |
| Real Telebirr, SMS, push, maps calls                                 | Staging smoke test before pilot                                         | Providers cost money and are not deterministic |
| Quality of Amharic copy                                              | Native reviewer reads every string (D-17)                               | Not machine-checkable                          |
| Fee fairness and merchant trust                                      | Pilot review with 20 merchants                                          | Business judgement                             |
| Email and SMS delivery rate                                          | Staging telecom gateway to allow-listed test numbers, then pilot report | Depends on the provider                        |
| Ethiopian legal rules (retention, e-commerce licence, data location) | Legal sign-off (NFR-67, NFR-35)                                         | Legal, not code                                |
| Rider work status (contractor or employee)                           | Legal decision (SRS open question 10)                                   | Legal                                          |
| Physical delivery and cash handling                                  | Pilot observation                                                       | Real-world process                             |
| Device-specific rendering on low-cost phones                         | Device lab, at least 5 phones (NFR-56)                                  | Hardware                                       |

---

## 9.20 Open items for this doc

**Status (29 Dec 2026):** the owner accepted every recommendation in this table. They are now decisions. Still open: the minimum payout amount (D-26, to be verified) and the Telebirr signature details (D-27, from the provider's spec).

| #                                  | Item                                                                                                           | Owner                                                           |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| D-31                               | Test tools: Vitest, Supertest, Playwright, Maestro. **Accepted.**                                              | Backend and frontend leads                                      |
| D-32                               | CI must start a Postgres 16 service and run migrations before tests (release blocker, from the worksim CI gap) | DevOps                                                          |
| D-33                               | Telebirr sandbox credentials for staging (never in repo)                                                       | **Decided:** owner or PM (M)                                    |
| D-34                               | Staging SMS                                                                                                    | **Decided:** real telecom gateway with a test-number allow-list |
| D-35                               | Who runs the penetration test and the restore drill                                                            | **Decided:** PM (M)                                             |
| D-36, D-37, D-38, D-43, D-46, D-47 | **Decided** (doc 10, 10.12). Tests in 9.6 and 9.22 follow these decisions.                                     | Product, backend lead                                           |

---

## 9.21 Checklist check (production documentation checklist 2026)

- [ ] Unit, integration, system, contract, security, performance and accessibility levels each defined (checklist 5.1, 5.2 to 5.6).
- [ ] Test data uses realistic roles, separate from production (checklist 5.7).
- [ ] Negative, boundary and concurrency cases exist for money, stock and state (checklist 5.5, 9.4, 9.6, 9.11).
- [ ] Duplicate requests, double taps and lost responses are tested (checklist 3.7, T-ORD-09, T-API-05, SC-23).
- [ ] Expired tokens, reused links and codes are tested (T-AUTH-12, T-AUTH-29, SC-11).
- [ ] Permission changes and disabled accounts are tested (T-SEC-03, T-SEC-04).
- [ ] Access control and ownership (IDOR) tested for every resource type (checklist 2.5, 9.8).
- [ ] External failures, timeouts and retries tested (checklist 5.5, 5.6).
- [ ] Restore is tested, not only backup (checklist 5.6, T-NFR-06).
- [ ] Migrations tested on realistic data (checklist 5.3, T-DB-22).
- [ ] Logs and monitoring checked for leaks (checklist 6, T-SEC-09).
- [ ] Each SRS scenario SC-01 to SC-50 has a test with a real test ID (9.14), no free-text placeholders.
- [ ] Each FR with a P1 phase is covered by at least one test in the test map, or is listed as manual (9.19).
- [ ] Test case template fields (ID, requirement, preconditions, steps, expected, actual, status, evidence) are recorded in the test tracker (checklist 5.8).

---

## 9.22 Tests added after the cross-check (doc 10)

These cover gaps found in doc 10. All P1.

### 9.22.1 Security and platform

| ID       | What                          | How                                                                            | Expected                                                                                        |
| -------- | ----------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| T-SEC-33 | Log header redaction (NFR-74) | Request with `Authorization`, `Cookie`, `X-CSRF-Token`; capture pino-http logs | Values shown as `[REDACTED]`                                                                    |
| T-SEC-34 | CSRF (web)                    | State-changing cookie request without or with wrong `X-CSRF-Token`             | 403 CSRF_FAILED                                                                                 |
| T-SEC-35 | JWT pinning                   | Token signed with `none`, another alg, wrong `iss` or `aud`                    | 401 on each                                                                                     |
| T-SEC-36 | CORS in every environment     | Unlisted origin in development and production builds                           | No `Access-Control-Allow-Origin`                                                                |
| T-SEC-37 | Body size                     | 17 KB JSON on a normal route; 101 KB on `/rider/sync`                          | 413 PAYLOAD_TOO_LARGE on both; 90 KB on `/rider/sync` passes                                    |
| T-SEC-38 | Trust proxy (NFR-72)          | Fake `X-Forwarded-For` from the client                                         | Rate limit keyed on the real client IP, not the fake one                                        |
| T-SEC-39 | Request id                    | Client sends `X-Request-Id: <script>`                                          | Server makes its own id; client value dropped                                                   |
| T-SEC-40 | Cache and robots headers      | Authenticated GET; public catalog GET                                          | `no-store` on private; `public, max-age=60` + `ETag` on public; `X-Robots-Tag: noindex` on both |
| T-SEC-41 | Verification token binding    | Token from `reset_password` OTP used on register                               | 401 VERIFICATION_EXPIRED                                                                        |
| T-SEC-42 | Error envelope                | Any error                                                                      | Has `errorCode` and `requestId`; no `NOT_OWNER`, `OUT_OF_STOCK` or `REPLAY_SUSPECTED` returned  |

### 9.22.2 Auth, sessions, MFA

| ID        | Function                          | Case                                           | Expected                                                 |
| --------- | --------------------------------- | ---------------------------------------------- | -------------------------------------------------------- |
| T-AUTH-33 | OTP lock across requests (FR-007) | 3 wrong on request A, new request B, 2 wrong   | Number locked; B also refused; new send refused with 423 |
| T-AUTH-34 | Refresh grace (D-46)              | Same old token twice within 30 s, same session | Same new pair returned; family not revoked               |
| T-AUTH-35 | Refresh grace ends                | Same old token after 31 s                      | Family revoked, 401 SESSION_REUSED                       |
| T-AUTH-36 | Old family token                  | Token two rotations old                        | Family revoked                                           |
| T-AUTH-37 | Sign-in during deletion grace     | Correct password                               | DataRequest cancelled, user active, audit row            |
| T-AUTH-38 | Frozen account                    | Sign-in                                        | 403 ACCOUNT_FROZEN                                       |
| T-MFA-01  | verifyMfa                         | TOTP code reused in the same step              | 401 INVALID_CODE                                         |
| T-MFA-02  | verifyMfa                         | Recovery code used twice                       | Second refused                                           |
| T-MFA-03  | field agent (FR-290)              | Field agent signs in                           | MFA required                                             |

### 9.22.3 Payments and webhooks

| ID       | Function               | Case                                                | Expected                                            |
| -------- | ---------------------- | --------------------------------------------------- | --------------------------------------------------- |
| T-WH-01  | handleTelebirrCallback | Valid event with a 2-hour-old timestamp             | Processed (no timestamp rejection)                  |
| T-WH-02  | handleTelebirrCallback | First attempt crashes after insert                  | Retry processes it (row exists, `processedAt` null) |
| T-WH-03  | handleTelebirrCallback | Callback says success, status query says failed     | Payment not marked paid; alert                      |
| T-WH-04  | handleTelebirrCallback | 5 failed processing attempts                        | Dead-letter row and Finance alert                   |
| T-PAY-07 | startPayment           | `POST /payments/:id/start` while a checkout is open | 409 PAYMENT_ALREADY_STARTED                         |

### 9.22.4 Uploads

| ID       | Function      | Case                                         | Expected                                                  |
| -------- | ------------- | -------------------------------------------- | --------------------------------------------------------- |
| T-UPL-01 | initUpload    | Same file twice (same checksum)              | Same upload returned (FR-242)                             |
| T-UPL-02 | processUpload | Scanner down                                 | Stays `processing`, retried; never `ready`                |
| T-UPL-03 | files link    | Another user asks for a private licence link | 404                                                       |
| T-UPL-04 | initUpload    | Quota at 100 %                               | 422 STORAGE_QUOTA_REACHED (SC-48); 80 % returns a warning |
| T-UPL-05 | upload expiry | Never completed after 24 h                   | Purged                                                    |

### 9.22.5 Orders, pickup, delivery

| ID        | Function                | Case                                                    | Expected                                                                           |
| --------- | ----------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| T-PCK-01  | confirmPickupCode       | Right code, COD with `collectedSantim`                  | Order delivered, cash entry created, payment paid, stock consumed — all or nothing |
| T-PCK-02  | confirmPickupCode       | 5 wrong                                                 | 423 PICKUP_CODE_LOCKED; call-center unlock works and is audited                    |
| T-DCD-01  | reissueDeliveryCode     | Buyer reissues                                          | Old code fails, new code works; attempts not reset                                 |
| T-DCD-02  | reissueDeliveryCode     | Fourth reissue                                          | 429                                                                                |
| T-DCD-03  | delivery code view      | Rider or merchant calls `GET /orders/:id/delivery-code` | 404                                                                                |
| T-CMP-01  | completeDeliveredOrders | Return window passed, no open return                    | Order completed; stock unchanged                                                   |
| T-CMP-02  | completeDeliveredOrders | Open return                                             | Order stays                                                                        |
| T-RET-10  | createReturn            | Order already `completed`                               | 422 RETURN_WINDOW_CLOSED (D-38)                                                    |
| T-REV-10  | submitReview            | Order `delivered`, not completed                        | Allowed (D-38)                                                                     |
| T-CASH-01 | enforceRiderCashLimit   | Two entries, one deposit                                | held = sum(entries) − deposit (no double count)                                    |
| T-CASH-02 | recordCashCollected     | Collected less than expected, with reason               | Difference posted to `cash_discrepancy`; ledger balances                           |

### 9.22.6 Catalog, search, cart, onboarding, other

| ID        | Area               | Case                                             | Expected                                                                |
| --------- | ------------------ | ------------------------------------------------ | ----------------------------------------------------------------------- |
| T-SRCH-01 | search             | Amharic and English synonym ("ፍሬን" and "brake")  | Same results (SearchSynonym)                                            |
| T-SRCH-02 | search             | 1,000 per minute from one CGNAT IP, many devices | Not blocked; per-device limits apply                                    |
| T-CART-01 | cart               | Add from a second shop                           | "Replace cart?" required (FR-125)                                       |
| T-ONB-01  | shop onboarding    | Stop at step 2, come back                        | Resumes at step 2 (`onboardingStep`, 3 steps, D-39)                     |
| T-IMP-10  | bulkImportListings | Row matches a Part by brand + part number        | Listing linked to that Part, no new Part                                |
| T-IMP-11  | bulkImportListings | Row with unknown part                            | New Part in `draft`; listing not live                                   |
| T-CON-01  | consent re-accept  | New Terms version published                      | Next write needs re-accept (403 CONSENT_REQUIRED); reads still work     |
| T-CON-02  | consent withdraw   | Analytics consent withdrawn                      | `POST /analytics/events` stores nothing for that user                   |
| T-FLG-01  | app config         | Feature flag off                                 | Endpoint behind it returns 404; `GET /app-config` shows it off          |
| T-LGT-01  | light profile      | Customer orders without full profile             | Order placed; only needed fields asked                                  |
| T-SHR-01  | share page         | Listing removed                                  | Real 404 with `noindex`; no merchant phone or address on any share page |
| T-SHR-02  | share page         | Live listing                                     | OG tags, canonical and Product JSON-LD present; price matches server    |

### 9.22.7 Idempotency and stock (D-37, doc 5 5.1.3)

| ID       | Function                   | Case                                                                | Expected                                                                               |
| -------- | -------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| T-IDM-01 | handleTelebirrCallback     | Same paid event twice, in parallel                                  | Payment paid once; `consume` once (one `StockMovement` row); one ledger group          |
| T-IDM-02 | payment paid               | Callback and re-check job confirm the same payment at the same time | One wins; stock and ledger change once                                                 |
| T-IDM-03 | recordCashCollected        | Offline queue sends the same cash event twice                       | One `CashEntry`, one `consume`, second gets current state                              |
| T-IDM-04 | consumeStock               | Called twice for the same order line                                | Second returns `applied: false`; quantity unchanged                                    |
| T-IDM-05 | releaseStock after consume | Bug path: release a consumed line                                   | 500 `INTERNAL_ERROR`, `STOCK_SEQUENCE_ERROR` alert logged, no change                   |
| T-IDM-06 | rejectOrder                | Paid Telebirr order rejected, then the reject request is retried    | One `restock`, one refund                                                              |
| T-IDM-07 | POST /orders               | Same key while the first request is still running                   | Second waits then gets the same order, or 409 `REQUEST_IN_PROGRESS` with `Retry-After` |
| T-IDM-08 | POST /orders               | First request failed with 500 (rolled back)                         | Retry with the same key runs again and succeeds; one order                             |
| T-IDM-09 | ledger                     | Same `entryGroupId` posted twice                                    | Unique violation; second posting refused (DB-27)                                       |
| T-IDM-10 | POST /payments/:id/start   | Called twice while checkout is valid                                | Same `checkoutUrl`; Telebirr called once                                               |
| T-IDM-11 | return restock             | Return received twice                                               | One `return_restock`                                                                   |
| T-IDM-12 | Telebirr fee               | Paid event                                                          | Fee posted to `payment_fee_expense`; merchant payout not reduced by it (D-6)           |
| T-SB-01  | Supabase access            | Call the Supabase Data API with the anon key for an app table       | Refused (not exposed / RLS deny) (doc 4, 4.0.1)                                        |
| T-SMS-01 | staging SMS                | Send to a number not on the allow-list                              | Logged and dropped; no SMS sent (D-34)                                                 |
