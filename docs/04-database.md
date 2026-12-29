# 4. Database Requirements and ER Diagram

**Project:** Meda Garage · **Status:** Final draft v1.2 (for review, updated with owner decisions D-6, D-7, D-26, D-37, D-39) · **Date:** 29 Dec 2026
**Phase:** P1 for entities 4.2.1 to 4.2.12 and all constraints. P2 entities are in 4.2.13 and are not in the first migration.
**Depends on:** 3. Use Cases · SRS section 2, 3 (NFR-12, NFR-13, NFR-14, NFR-15, NFR-16, NFR-23, NFR-38, NFR-39)
**Feeds into:** `prisma/schema.prisma`, 5. API, 8. Function spec, 9. Test plan

> This doc becomes `prisma/schema.prisma` almost line for line. Write it here first. Anything not clear here must not be guessed in code.

---

## 4.0 Design rules that apply to every table

| Rule                             | Detail                                                                                                                                                                                                                                                                                                                                                            | Source                |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| Primary key                      | Every table has `id` as UUID v7 (time-sorted, good for indexes). In Prisma use `@default(uuid(7))`; plain `uuid()` makes v4.                                                                                                                                                                                                                                      | Checklist 1.1         |
| Time                             | All times stored as `timestamptz` in UTC. Shown in Africa/Addis_Ababa. Daily stats use Addis time.                                                                                                                                                                                                                                                                | NFR-16, SC-40         |
| Money                            | All money is `Int` in **santim** (1 ETB = 100 santim). No floats, ever. Ledger uses `BigInt`.                                                                                                                                                                                                                                                                     | NFR-13                |
| City                             | Every shop, zone, config, order and payout has `cityId`, even if only Addis exists in P1.                                                                                                                                                                                                                                                                         | NFR-12                |
| Created and updated              | Every table has `createdAt`, `updatedAt`. Sensitive tables also have `createdById` and `updatedById`.                                                                                                                                                                                                                                                             | Checklist 1.1, 1.5    |
| Optimistic lock                  | Editable rows have `version Int`. Each update checks the version.                                                                                                                                                                                                                                                                                                 | NFR-15, SC-41         |
| No hard delete of money or audit | Orders, payments, ledger, payouts and audit log are never hard-deleted.                                                                                                                                                                                                                                                                                           | FR-046, NFR-39        |
| Soft delete                      | Listings, files and addresses use `deletedAt`. Hidden by default in every query.                                                                                                                                                                                                                                                                                  | FR-246, checklist 1.4 |
| Secrets                          | Passwords, OTP codes, delivery codes and refresh tokens are stored only as hashes. Provider tokens are encrypted at rest.                                                                                                                                                                                                                                         | NFR-18, NFR-23        |
| Hosting                          | Supabase managed PostgreSQL for now (D-7). See 4.0.1.                                                                                                                                                                                                                                                                                                             | NFR-35                |
| Personal data                    | Phone, ID and licence fields are encrypted at rest (AES-256-GCM, key in secrets manager, key id stored with the value so keys can rotate). An encrypted value is different every time, so it can never be unique or searched; every encrypted field that needs lookup or uniqueness has a separate `…BlindIndex` column (keyed HMAC) that holds the unique index. | NFR-23, NFR-24        |

### 4.0.1 Supabase rules (D-7, "Supabase for now")

Supabase is only the database host (and, by default, the private file store). The API in this repo stays the **only** way in.

| Rule                    | Detail                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Postgres version        | Use the major version of the Supabase project (16 or newer). CI runs the same major version with PostGIS (doc 9, 9.1.2).                                                                                                                                                                                                                                                                                             |
| Extensions              | Enable `postgis` (shop and zone geography) and `pg_trgm` (search) in the first migration.                                                                                                                                                                                                                                                                                                                            |
| Connections             | The app uses the **pooled** connection string (`DATABASE_URL`, transaction mode). Prisma migrations use the **direct** connection (`DIRECT_URL`). No session-level features through the pooler: no session advisory locks, no `LISTEN/NOTIFY`, `SET LOCAL` only. The job queue uses `FOR UPDATE SKIP LOCKED` inside one transaction, which works with the pooler.                                                    |
| No direct client access | Do **not** use Supabase Auth, the auto-generated Data API (PostgREST), GraphQL or Realtime for app data. App tables live in a schema that the Data API does not expose (for example `app`), the Data API is turned off for it, and Row Level Security is enabled with **no** policies as a second lock. The `service_role` key and database password are server secrets only; they never go into web or mobile apps. |
| Roles                   | Create the app role, the `retention_job` role and the audit grants (DB-11, DB-20) in a hand-written migration. The app never connects as `postgres`.                                                                                                                                                                                                                                                                 |
| Backups                 | A paid plan with daily backups (meets NFR-07: RPO 24 h). The restore drill restores into a separate Supabase project, never over production (doc 9, T-NFR-06).                                                                                                                                                                                                                                                       |
| Region                  | The available region with the lowest latency from Addis Ababa, measured before go-live. Legal review of the location is still open (NFR-35).                                                                                                                                                                                                                                                                         |
| Files                   | Private Supabase Storage buckets with signed URLs, behind `src/integrations/storage/` so the store can change later (FR-247). Licences and ID files are never in a public bucket.                                                                                                                                                                                                                                    |
| Leaving Supabase        | Nothing in the schema is Supabase-specific, so a move is a standard Postgres dump and restore.                                                                                                                                                                                                                                                                                                                       |

---

## 4.1 Entity list

| #   | Entity                 | Purpose                                                                             | Group    | Phase |
| --- | ---------------------- | ----------------------------------------------------------------------------------- | -------- | ----- |
| 1   | User                   | A person with an account                                                            | Identity | P1    |
| 2   | UserCredential         | Password hash and MFA secret (separate table, limits who can read it)               | Identity | P1    |
| 3   | SocialAccount          | Google or Facebook link                                                             | Identity | P1    |
| 4   | OtpRequest             | One OTP send and its state (hashed code)                                            | Identity | P1    |
| 5   | Session                | One signed-in device (refresh token family)                                         | Identity | P1    |
| 6   | LoginAttempt           | Each sign-in result (last 10 shown to user)                                         | Identity | P1    |
| 7   | RoleAssignment         | Roles a user holds (Customer, Merchant, Rider, Admin, etc.)                         | Identity | P1    |
| 8   | Consent                | One accepted document with version, time, IP, device                                | Legal    | P1    |
| 9   | PolicyDocument         | Terms, Privacy, Merchant Agreement, Rider Agreement and their versions              | Legal    | P1    |
| 10  | Address                | Customer delivery address                                                           | Profile  | P1    |
| 11  | Vehicle                | Customer's saved vehicle                                                            | Profile  | P1    |
| 12  | Favourite              | Saved part or shop                                                                  | Profile  | P1    |
| 13  | Shop                   | A merchant's shop                                                                   | Merchant | P1    |
| 14  | ShopStaff              | Staff user for a shop                                                               | Merchant | P1    |
| 15  | ShopDocument           | Licence, TIN proof (private)                                                        | Merchant | P1    |
| 16  | ShopPhoto              | Shop gallery image                                                                  | Merchant | P1    |
| 17  | ShopHours              | Working hours per day                                                               | Merchant | P1    |
| 18  | PayoutAccount          | Bank or Telebirr account for payouts (encrypted)                                    | Merchant | P1    |
| 19  | Part                   | Catalog part (shared, moderated)                                                    | Catalog  | P1    |
| 20  | Fitment                | Which vehicle models a part fits, with source and version                           | Catalog  | P1    |
| 21  | Listing                | A shop's offer for a part (price, stock, condition)                                 | Catalog  | P1    |
| 22  | ListingVariant         | Option (size, season) with its own price and stock                                  | Catalog  | P1    |
| 23  | ListingPhoto           | Photo for a listing                                                                 | Catalog  | P1    |
| 24  | ListingHistory         | Price and quantity change log                                                       | Catalog  | P1    |
| 25  | Upload                 | Every uploaded file (owner, type, size, status, scan result)                        | Files    | P1    |
| 26  | Cart                   | Customer cart (one merchant in P1)                                                  | Ordering | P1    |
| 27  | CartItem               | Line in cart                                                                        | Ordering | P1    |
| 28  | Order                  | One order                                                                           | Ordering | P1    |
| 29  | OrderItem              | Line on order (price and name copied at purchase)                                   | Ordering | P1    |
| 30  | OrderStatusHistory     | Each status change with actor and reason                                            | Ordering | P1    |
| 31  | Payment                | One payment attempt (Telebirr or COD)                                               | Money    | P1    |
| 32  | PaymentEvent           | Each provider callback (for replay protection)                                      | Money    | P1    |
| 33  | Refund                 | One refund attempt                                                                  | Money    | P1    |
| 34  | LedgerEntry            | Every money movement (double-entry)                                                 | Money    | P1    |
| 35  | Payout                 | Money owed to a merchant in a batch                                                 | Money    | P1    |
| 36  | PayoutBatch            | Weekly batch with approval state                                                    | Money    | P1    |
| 37  | Delivery               | Rider job for one order                                                             | Delivery | P1    |
| 38  | DeliveryCode           | Hashed 4-digit code, attempt count, lock state                                      | Delivery | P1    |
| 39  | DeliveryEvent          | Each rider status step                                                              | Delivery | P1    |
| 40  | Rider                  | Rider profile, verification, status                                                 | Delivery | P1    |
| 41  | RiderShift             | Online and offline periods                                                          | Delivery | P1    |
| 42  | CashEntry              | Cash collected per order                                                            | Money    | P1    |
| 43  | CashDeposit            | Rider's deposit to Finance                                                          | Money    | P1    |
| 44  | DeliveryZone           | Polygon with fee rules                                                              | Config   | P1    |
| 45  | ConfigVersion          | Versioned platform settings                                                         | Config   | P1    |
| 46  | FeatureFlag            | P2 flags per city and role                                                          | Config   | P1    |
| 47  | Return                 | Return request                                                                      | Returns  | P1    |
| 48  | ReturnDecision         | Admin decision (one per step)                                                       | Returns  | P1    |
| 49  | Dispute                | Second challenge to a decision                                                      | Returns  | P1    |
| 50  | Review                 | Rating and comment for one order and direction                                      | Trust    | P1    |
| 51  | ReviewReply            | Merchant's single public reply                                                      | Trust    | P1    |
| 52  | Report                 | User report on user, listing, review or merchant                                    | Trust    | P1    |
| 53  | Notification           | In-app notification item                                                            | Notify   | P1    |
| 54  | NotificationDelivery   | Push and SMS result per attempt                                                     | Notify   | P1    |
| 55  | NotificationPreference | Per user, per category, per channel                                                 | Notify   | P1    |
| 56  | Job                    | Background job with retry state                                                     | Jobs     | P1    |
| 57  | DeadLetter             | Job that failed after all retries                                                   | Jobs     | P1    |
| 58  | IdempotencyKey         | Stored result for one client request key                                            | System   | P1    |
| 59  | AuditLog               | Immutable record of sensitive actions                                               | Audit    | P1    |
| 60  | CallLog                | Call-center call notes                                                              | Support  | P1    |
| 61  | DataRequest            | Export or deletion request with due date                                            | Privacy  | P1    |
| 62  | Announcement           | System banner                                                                       | Config   | P1    |
| 63  | MerchantReport         | Monthly commission and payout summary                                               | Money    | P1    |
| 64  | Category               | Part category tree (was in 4.2.5, missing from this list)                           | Catalog  | P1    |
| 65  | VehicleModel           | Make, model, years (was in 4.2.5, missing from this list)                           | Catalog  | P1    |
| 66  | DeliveryOffer          | One job offer to one rider (was in 4.2.9, missing from this list)                   | Delivery | P1    |
| 67  | City                   | City (was in 4.2.10, missing from this list)                                        | Config   | P1    |
| 68  | VerificationToken      | Short-lived token after OTP, bound to purpose and phone (used by doc 8 F-05)        | Identity | P1    |
| 69  | OtpLock                | Per-phone OTP lock (FR-007)                                                         | Identity | P1    |
| 70  | RefreshTokenUse        | Every rotated refresh token hash in a family, for reuse detection                   | Identity | P1    |
| 71  | DeviceToken            | Push token per device (FR-200)                                                      | Notify   | P1    |
| 72  | Quote                  | Checkout quote snapshot, 10 minutes (doc 8 F-17)                                    | Ordering | P1    |
| 73  | PickupCode             | Hashed pickup code for pickup orders (FR-287)                                       | Ordering | P1    |
| 74  | PromoCode              | Promo or referral code and its rules (FR-146)                                       | Ordering | P1    |
| 75  | PromoRedemption        | One use of a promo code                                                             | Ordering | P1    |
| 76  | ImportJob              | Bulk import run with counts and error file (doc 8 F-40)                             | Catalog  | P1    |
| 77  | SpecialOffer           | Merchant offer waiting for admin approval (FR-102)                                  | Catalog  | P1    |
| 78  | PartRequest            | "Request a part" from a customer (FR-116)                                           | Catalog  | P1    |
| 79  | RecentSearch           | Customer's recent searches (FR-113)                                                 | Profile  | P1    |
| 80  | RecentlyViewed         | Customer's recently viewed listings (FR-114)                                        | Profile  | P1    |
| 81  | UserBlock              | One user blocks another (FR-057)                                                    | Trust    | P1    |
| 82  | RiderIssue             | Rider issue report with optional photo (FR-180)                                     | Delivery | P1    |
| 83  | ReturnEvidence         | Photos and comments on a return, by side (FR-183, FR-185)                           | Returns  | P1    |
| 84  | ShopChangeRequest      | Pending change to licence, TIN or address while old data stays live (FR-078)        | Merchant | P1    |
| 85  | SearchSynonym          | English and Amharic terms and spellings that mean the same part (FR-105)            | Catalog  | P1    |
| 86  | ListingSearch          | Denormalised search row per live listing (performance, NFR-01)                      | Catalog  | P1    |
| 87  | StockMovement          | One row per stock change per order line; makes every stock change idempotent (D-37) | Catalog  | P1    |

---

## 4.2 Entity detail

Phase: every entity in 4.2.1 to 4.2.12 is P1. Phase 2 entities are in 4.2.13 and are not in the first migration.

Types use Prisma names. `?` means nullable. Enums are listed in 4.4.

### 4.2.1 Identity

**User**

| Field                   | Type            | Constraints                  | Notes                                                                                                                                                                                                                 |
| ----------------------- | --------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id                      | String (UUID)   | PK                           |                                                                                                                                                                                                                       |
| phoneEncrypted          | Bytes           | required                     | `+2519XXXXXXXX`, encrypted at rest. Never indexed.                                                                                                                                                                    |
| phoneBlindIndex         | String          | unique, required             | Keyed HMAC of the E.164 number. All lookups and the unique rule use this column.                                                                                                                                      |
| phoneLast3              | String          | 3 chars                      | For masked display (`+251 9•• ••• 678`) without decrypting.                                                                                                                                                           |
| phoneVerifiedAt         | DateTime?       |                              | Set on successful OTP                                                                                                                                                                                                 |
| fullName                | String          | max 120                      |                                                                                                                                                                                                                       |
| avatarUploadId          | String?         | FK → Upload.id               |                                                                                                                                                                                                                       |
| preferredLanguage       | Enum Language   | default `en`                 | `en`, `am`                                                                                                                                                                                                            |
| timezone                | String          | default `Africa/Addis_Ababa` |                                                                                                                                                                                                                       |
| status                  | Enum UserStatus | default `active`             | `active`, `suspended`, `banned`, `deactivated`, `pending_deletion`, `deleted`, `frozen` (recycled number under review, FR-289). A password lock is **not** a status: it is `lockedUntil > now`, so it ends by itself. |
| lockedUntil             | DateTime?       |                              | Failed-login lock (FR-024)                                                                                                                                                                                            |
| suspendedReason         | String?         |                              | Shown to user (FR-036)                                                                                                                                                                                                |
| emailEncrypted          | Bytes?          |                              | Optional (FR-031)                                                                                                                                                                                                     |
| emailVerifiedAt         | DateTime?       |                              |                                                                                                                                                                                                                       |
| deletionRequestedAt     | DateTime?       |                              | Starts 14-day grace (FR-045)                                                                                                                                                                                          |
| deletionDueAt           | DateTime?       |                              | Erasure due within 30 days (FR-046)                                                                                                                                                                                   |
| legalHold               | Boolean         | default false                | Blocks purge (FR-260)                                                                                                                                                                                                 |
| isBusiness              | Boolean         | default false                | Garage or mechanic business account (FR-043)                                                                                                                                                                          |
| businessName            | String?         | max 160                      | Shown on receipts (FR-043)                                                                                                                                                                                            |
| businessTinEncrypted    | Bytes?          |                              | FR-043                                                                                                                                                                                                                |
| isLightProfile          | Boolean         | default false                | Created by a call-center agent for a caller with no app account (FR-221). Becomes `false` when the person registers with the same number.                                                                             |
| lightProfileCreatedById | String?         | FK → User.id                 | Agent who created it                                                                                                                                                                                                  |
| createdAt, updatedAt    | DateTime        |                              |                                                                                                                                                                                                                       |
| version                 | Int             | default 1                    | Optimistic lock                                                                                                                                                                                                       |

Constraints: `phoneBlindIndex` unique over all rows, including deleted rows, so a number can be reused only after the grace and purge rules have run (see 4.7). Purge replaces it with a tombstone value. A recycled number (FR-289) is released by staff, who set the old row to `frozen` and tombstone its blind index.

**UserCredential**

| Field               | Type      | Constraints                          | Notes                                                            |
| ------------------- | --------- | ------------------------------------ | ---------------------------------------------------------------- |
| userId              | String    | PK, FK → User.id, on delete restrict | One row per user                                                 |
| passwordHash        | String    | required when password set           | Argon2id (preferred) or bcrypt cost ≥ 12 (NFR-18). Decision D-2. |
| passwordChangedAt   | DateTime  |                                      | Used to revoke older sessions                                    |
| totpSecretEncrypted | Bytes?    |                                      | Required for Admin roles (FR-033)                                |
| totpEnabledAt       | DateTime? |                                      |                                                                  |
| recoveryCodeHashes  | String[]  | 10 items, each hashed                | Shown once (FR-033)                                              |

**SocialAccount**

| Field          | Type                        | Constraints                   | Notes                                   |
| -------------- | --------------------------- | ----------------------------- | --------------------------------------- |
| id             | String                      | PK                            |                                         |
| userId         | String                      | FK → User.id, restrict        |                                         |
| provider       | Enum (`google`, `facebook`) |                               |                                         |
| providerUserId | String                      | unique together with provider | Never the email                         |
| linkedAt       | DateTime                    |                               |                                         |
| unlinkedAt     | DateTime?                   |                               | Last method cannot be unlinked (FR-019) |

Unique: (`provider`, `providerUserId`).

**OtpRequest**

| Field           | Type                                                                                                           | Constraints   | Notes                                                                             |
| --------------- | -------------------------------------------------------------------------------------------------------------- | ------------- | --------------------------------------------------------------------------------- |
| id              | String                                                                                                         | PK            |                                                                                   |
| phoneBlindIndex | String                                                                                                         | index         | Lookup without plain phone                                                        |
| purpose         | Enum (`register`, `login`, `reset_password`, `change_phone`, `link_account`, `staff_consent`, `payout_change`) |               |                                                                                   |
| codeHash        | String                                                                                                         |               | HMAC-SHA256 with server pepper, bound to phone and purpose. Never plain. (NFR-18) |
| expiresAt       | DateTime                                                                                                       |               | Created + 5 minutes (FR-004)                                                      |
| usedAt          | DateTime?                                                                                                      |               | Single use (FR-008)                                                               |
| wrongAttempts   | Int                                                                                                            | default 0     | Block at 5 (FR-007)                                                               |
| deviceId        | String?                                                                                                        | index         | For the 10-per-device-per-day limit (FR-006)                                      |
| sentVia         | Enum (`sms`, `voice`)                                                                                          | default `sms` | SC-06                                                                             |
| smsStatus       | Enum (`queued`, `sent`, `delivered`, `failed`)                                                                 |               | Needed for FR-206                                                                 |
| createdAt       | DateTime                                                                                                       | index         |                                                                                   |

Index: (`phoneBlindIndex`, `createdAt`) for the per-hour send limit.

**OtpLock** (FR-007): `phoneBlindIndex` (PK), `wrongCount` (Int), `windowStartedAt`, `lockedUntil?`. Wrong codes on **any** OTP request for the number add to `wrongCount`. At 5 within 15 minutes, `lockedUntil = now + 15 min`. While locked, both "send" and "verify" are refused for that number. A new OTP request does **not** reset the count.

**VerificationToken**: `id`, `tokenHash` (unique, SHA-256 of 32 random bytes), `purpose` (same enum as OtpRequest), `phoneBlindIndex`, `userId?`, `expiresAt` (5 minutes), `usedAt?`, `createdAt`. Each endpoint that accepts a token checks purpose **and** phone (a `register` token cannot reset a password).

**Session**

| Field             | Type      | Constraints            | Notes                                                                                               |
| ----------------- | --------- | ---------------------- | --------------------------------------------------------------------------------------------------- |
| id                | String    | PK                     |                                                                                                     |
| userId            | String    | FK → User.id, restrict |                                                                                                     |
| familyId          | String    | index                  | All rotations of one login share a family (NFR-19)                                                  |
| refreshTokenHash  | String    | unique                 | Only hash stored                                                                                    |
| previousTokenHash | String?   |                        | Last rotated hash; used for the short retry grace (D-46)                                            |
| previousRotatedAt | DateTime? |                        | When `previousTokenHash` was replaced                                                               |
| rememberMe        | Boolean   |                        | 30 days vs 24 h idle (FR-020)                                                                       |
| deviceLabel       | String    | max 120                |                                                                                                     |
| appVersion        | String?   |                        | FR-029                                                                                              |
| approxRegion      | String?   |                        | City-level only, from IP (FR-029)                                                                   |
| lastActiveAt      | DateTime  |                        |                                                                                                     |
| expiresAt         | DateTime  |                        |                                                                                                     |
| revokedAt         | DateTime? |                        | Set, never deleted, so reuse can be detected                                                        |
| revokeReason      | Enum?     |                        | `logout`, `logout_all`, `password_reset`, `password_change`, `reuse_detected`, `admin`, `suspended` |

Index: (`userId`, `revokedAt`), (`familyId`).

**RefreshTokenUse**: `tokenHash` (PK), `sessionId`, `familyId`, `rotatedAt`. Every refresh token that has been rotated is kept here until the family expires. If any of these hashes is presented again (outside the D-46 grace), the whole family is revoked. Keeping only one `previousTokenHash` would miss a token that is two or more rotations old.

**LoginAttempt**: `id`, `userId?` (null when number unknown), `phoneBlindIndex`, `method` (`password`, `otp`, `google`, `facebook`), `result` (`success`, `wrong_password`, `wrong_otp`, `locked`, `unknown_account`), `ip`, `deviceId`, `createdAt`. Index (`userId`, `createdAt`). Kept 90 days (NFR-38).

**RoleAssignment**

| Field       | Type                                                                                                                                     | Constraints                                                                                         |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| userId      | String                                                                                                                                   | FK                                                                                                  |
| role        | Enum Role (`customer`, `merchant_owner`, `merchant_staff`, `rider`, `field_agent`, `call_center`, `admin_ops`, `finance`, `super_admin`) |                                                                                                     |
| grantedById | String?                                                                                                                                  | FK → User.id. Null when the system grants the role at self-registration (customer, merchant_owner). |
| grantedAt   | DateTime                                                                                                                                 |                                                                                                     |
| revokedAt   | DateTime?                                                                                                                                |                                                                                                     |

Unique: (`userId`, `role`) where `revokedAt` is null (partial unique index).

### 4.2.2 Legal

**PolicyDocument**: `id`, `kind` (enum: `terms_customer`, `privacy`, `merchant_agreement`, `rider_agreement`, `returns_policy`, `prohibited_items`, `commission_schedule`, `cookie_notice`, `call_notice`), `version` (e.g. `2026.12.1`), `effectiveAt`, `contentUrl` (per language), `supersededAt`. Unique (`kind`, `version`).

**Consent**: `id`, `userId`, `consentType` (`policy`, `marketing`, `location`, `analytics`; FR-254 and SRS 4.3 need these separate from Terms), `policyId?` (FK → PolicyDocument, required when `consentType = policy`), `policyVersion?` (copied string), `acceptedAt`, `ip`, `device`, `channel` (`app`, `web`, `phone_assisted`), `agentId?` (for phone-assisted, FR-221), `withdrawnAt?`. Index (`userId`, `policyId`). Consent rows are never updated except `withdrawnAt`.

### 4.2.3 Profile

**Address**: `id`, `userId`, `label` (Home, Office, Garage, etc.), `contactName`, `contactPhone` (encrypted), `city`, `subCity`, `woreda`, `street`, `landmark`, `lat` and `lng` (Decimal 9,6), `zoneId?` (computed), `isDefault`, `deletedAt?`, `version`. Constraint: only one default per user (partial unique index where `isDefault` and `deletedAt` is null).

**Vehicle**: `id`, `userId`, `vehicleType` (`sedan`, `suv`, `truck`, `bus`, `motorcycle`, `tractor`), `make`, `model`, `year` (Int, 1950 to current year + 1), `plateNumber?` (format-checked, FR-042), `vinEncrypted?`, `avatarUploadId?`, `isActive`, `deletedAt?`. Only one active vehicle per user (partial unique).

**Favourite**: `userId`, `targetType` (`listing`, `shop`), `targetId`, `createdAt`. Unique (`userId`, `targetType`, `targetId`).

### 4.2.4 Merchant

**Shop**

| Field                          | Type                    | Constraints                                        | Notes                                                                                                                                                  |
| ------------------------------ | ----------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| id                             | String                  | PK                                                 |                                                                                                                                                        |
| ownerUserId                    | String                  | FK → User.id, restrict                             |                                                                                                                                                        |
| cityId                         | String                  | FK → City (table `City` not shown; P1 has one row) | NFR-12                                                                                                                                                 |
| name                           | String                  | max 120                                            |                                                                                                                                                        |
| tinEncrypted                   | Bytes                   | unique via blind index                             | FR-063                                                                                                                                                 |
| tinBlindIndex                  | String                  | unique among active shops                          | Duplicate TIN flagged (FR-063)                                                                                                                         |
| status                         | Enum ShopStatus         | see 4.4                                            | Starts `draft` while the wizard is not finished                                                                                                        |
| onboardingStep                 | Int                     | 1 to 3, default 1                                  | Wizard resume point (FR-061). 3 steps: business, shop, review and agree (D-39).                                                                        |
| description                    | String?                 | max 1000                                           |                                                                                                                                                        |
| maxOrdersPerDay                | Int?                    | ≥ 1                                                | Optional, set in shop settings (not in the wizard). Informational in P1.                                                                               |
| missedOrderCount               | Int                     | default 0                                          | Merchant timeouts (FR-150)                                                                                                                             |
| storageQuotaImages             | Int                     | default 500                                        | FR-248                                                                                                                                                 |
| createdByAgentId               | String?                 | FK → User.id                                       | Field agent (FR-074)                                                                                                                                   |
| verifiedAt                     | DateTime?               |                                                    | Verified badge (FR-072)                                                                                                                                |
| openState                      | Enum (`open`, `closed`) | default `closed`                                   | Availability toggle (FR-075)                                                                                                                           |
| acceptsUrgent                  | Boolean                 | default false                                      | FR-067                                                                                                                                                 |
| pickupEnabled, deliveryEnabled | Boolean                 |                                                    | FR-065                                                                                                                                                 |
| addressLine, subCity, woreda   | String                  |                                                    | FR-065                                                                                                                                                 |
| lat, lng                       | Decimal(9,6)            |                                                    | FR-066                                                                                                                                                 |
| location                       | geography(Point, 4326)  | GIST index                                         | Same point, for distance filter and sort (FR-107, FR-110). Kept in sync with lat/lng.                                                                  |
| zoneId                         | String?                 | FK → DeliveryZone                                  |                                                                                                                                                        |
| commissionBps                  | Int                     | default 700 (7 percent)                            | Basis points; FR-142. The effective rate is 0 while `trialEndsAt` is in the future (computed, then copied onto each order as `commissionBpsSnapshot`). |
| trialEndsAt                    | DateTime?               |                                                    | FR-079                                                                                                                                                 |
| acceptanceRate                 | Decimal(5,2)?           |                                                    | Cached metric (FR-157)                                                                                                                                 |
| ratingAvg                      | Decimal(3,2)?           |                                                    | Only when reviews ≥ 5 (FR-194)                                                                                                                         |
| ratingCount                    | Int                     | default 0                                          |                                                                                                                                                        |
| version                        | Int                     |                                                    |                                                                                                                                                        |

Constraints: `tinBlindIndex` unique where status is not `rejected` or `deleted`. `commissionBps` between 0 and 3000.

**ShopHours**: `shopId`, `dayOfWeek` (1 to 7), `opensAt` (time), `closesAt` (time), `is24h` (Boolean). Unique (`shopId`, `dayOfWeek`). Check: `closesAt > opensAt` when not 24h (FR-068).

**ShopChangeRequest** (FR-078): `id`, `shopId`, `changesJson` (only licence, TIN, address fields), `status` (`pending`, `approved`, `rejected`), `submittedById`, `reviewedById?`, `reviewedAt?`, `rejectReason?`. The live Shop row is changed only when the request is approved.

**ShopStaff**: `shopId`, `userId`, `role` (`owner`, `staff`), `addedAt`, `removedAt?`. Unique (`shopId`, `userId`) where `removedAt` is null.

**ShopDocument**: `id`, `shopId`, `kind` (`trade_licence`, `tin_proof`, `id_card`), `uploadId`, `status` (`pending`, `approved`, `rejected`), `reviewedById?`, `reviewedAt?`, `rejectReason?`. Files are in `Upload` with `private = true`.

**ShopPhoto**: `id`, `shopId`, `uploadId`, `title`, `description`, `sortOrder`, `deletedAt?`. Max 10 per shop (FR-069) enforced in service and by trigger.

**PayoutAccount**: `id`, `shopId`, `method` (`bank`, `telebirr`), `accountNameEncrypted`, `accountNumberEncrypted`, `accountNumberLast4` (plain, for display), `status` (`active`, `hold`, `inactive`), `holdUntil?`, `changedAt`. Changing details sets `hold` for 24 hours (FR-080).

### 4.2.5 Catalog

**Part**: `id`, `name`, `categoryId` (FK → Category), `brand`, `partNumber?`, `manufacturer?`, `origin?`, `productCode?`, `status` (`pending_moderation`, `approved`, `rejected`), `createdByShopId?`, `approvedById?`, `approvedAt?`, `searchVector` (tsvector, generated from name, brand, part number and category names in English and Amharic). Unique (`brand`, `partNumber`) where `partNumber` is not null and status is `approved`.

**SearchSynonym** (FR-105): `id`, `term`, `canonical`, `language` (`en`, `am`, `translit`). Example: `ፍሬን` → `brake`, `fren` → `brake`. Used to expand the query before full-text search.

**Category**: `id`, `slug`, `nameEn`, `nameAm`, `parentId?`, `isReturnable` (Boolean, FR-184), `isActive`. Unique `slug`.

**Fitment**: `id`, `partId`, `vehicleModelId` (FK → VehicleModel), `yearFrom?`, `yearTo?`, `source` (`supplier_list`, `manual`, `import`), `sourceVersion`, `verifiedAt?`. Unique (`partId`, `vehicleModelId`, `yearFrom`, `yearTo`). Only rows with `verifiedAt` set can show the "Fits your vehicle" badge (FR-109).

**VehicleModel**: `id`, `make`, `model`, `vehicleType`, `yearFrom`, `yearTo`, `importVersion`. Unique (`make`, `model`, `yearFrom`, `yearTo`).

**Listing**

| Field                 | Type                                                                     | Constraints                                  | Notes                                                                   |
| --------------------- | ------------------------------------------------------------------------ | -------------------------------------------- | ----------------------------------------------------------------------- |
| id                    | String                                                                   | PK                                           |                                                                         |
| shopId                | String                                                                   | FK → Shop.id, restrict                       |                                                                         |
| partId                | String                                                                   | FK → Part.id, restrict                       |                                                                         |
| condition             | Enum (`new`, `used`, `oem`, `aftermarket`)                               |                                              | FR-081                                                                  |
| priceSantim           | Int                                                                      | > 0 and ≤ 999,999,900                        | FR-082                                                                  |
| discountPercent       | Int                                                                      | 0 to 90, default 0                           | FR-083                                                                  |
| discountedPriceSantim | Int                                                                      | computed on write, never trusted from client | See doc 8, `computeDisplayPrice`                                        |
| quantity              | Int                                                                      | ≥ 0                                          | Stock (FR-094)                                                          |
| reservedQuantity      | Int                                                                      | default 0, ≥ 0                               | Stock held by orders from **placement** until delivery or release (D-5) |
| lowStockThreshold     | Int                                                                      | default 2                                    | FR-093                                                                  |
| status                | Enum (`draft`, `live`, `hidden`, `archived`, `suspended`, `auto_hidden`) |                                              |                                                                         |
| lastConfirmedAt       | DateTime                                                                 |                                              | Stale rule (FR-095)                                                     |
| description           | String?                                                                  | max 2000                                     |                                                                         |
| deletedAt             | DateTime?                                                                |                                              |                                                                         |
| version               | Int                                                                      |                                              | NFR-15                                                                  |

Constraints (also in DB as `CHECK`):

- `quantity >= 0`
- `reservedQuantity >= 0`
- `reservedQuantity <= quantity` (never reserve more stock than is on hand)
- `discountPercent BETWEEN 0 AND 90`
- `priceSantim > 0`
- Unique (`shopId`, `partId`, `condition`) where `deletedAt` is null and `status <> 'archived'`. This makes bulk import idempotent (FR-089).

Note: "available stock" = `quantity - reservedQuantity`. Stock moves (D-5, **D-37 decided**: stock leaves at payment):

| Event                                                                                                                    | Change                                                  | Movement kind    |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- | ---------------- |
| Order placed (`POST /orders`)                                                                                            | `reservedQuantity + qty`                                | `reserve`        |
| Payment confirmed: Telebirr paid (doc 8 F-23); COD cash recorded by the rider (F-28) or by the merchant at pickup (F-50) | `quantity − qty`, `reservedQuantity − qty`              | `consume`        |
| Cancel, reject, timeout, failed payment or failed delivery **before** payment                                            | `reservedQuantity − qty`                                | `release`        |
| Cancel, reject, timeout or failed delivery **after** payment (Telebirr only, because COD is paid at the door)            | `quantity + qty`, in the same transaction as the refund | `restock`        |
| Return received by the merchant and accepted                                                                             | `quantity + qty`                                        | `return_restock` |

Accepting an order does not change stock. Completion does not change stock. SRS FR-094 was updated in v0.3 to match.

**StockMovement** (idempotency for stock): `id`, `orderItemId` (FK), `returnId?` (FK, only for `return_restock`), `listingId`, `variantId?`, `kind` (`reserve`, `release`, `consume`, `restock`, `return_restock`), `quantity` (> 0), `createdAt`. Unique (`orderItemId`, `kind`) for the first four kinds; unique (`returnId`, `orderItemId`) for `return_restock`. Every stock function inserts this row first with `ON CONFLICT DO NOTHING` in the same transaction; if no row was inserted, the change was already made and the function does nothing. So a repeated request, a duplicate Telebirr callback, an offline-sync replay or a re-run job can never move stock twice. Allowed sequences per order line: `reserve` → (`consume` → optional `restock`) or `release`. A `consume` after a `release` (or the reverse) is rejected as a bug and alerts the team. Append only.

Variants rule: if a listing has variants, stock lives **only** on `ListingVariant`. The Listing's `quantity` and `reservedQuantity` are then kept at the sum of its variants (read-only, updated in the same transaction) and are never reserved directly. This stops double reservation.

**ListingVariant**: `id`, `listingId`, `optionName` (e.g. `size`), `optionValue` (e.g. `205/55R16`), `priceSantim`, `quantity`, `reservedQuantity`, `version`. Unique (`listingId`, `optionName`, `optionValue`). Same CHECKs as Listing.

**ListingPhoto**: `listingId`, `uploadId`, `sortOrder`, `isCover`. Max 6 (FR-081). Unique (`listingId`, `sortOrder`).

**ListingHistory**: `id`, `listingId`, `changedById`, `field` (`price`, `quantity`, `status`, `discount`), `beforeValue` (String), `afterValue` (String), `reason?`, `createdAt`. Append only.

### 4.2.6 Files

**Upload**

| Field           | Type                                                                                                                                                  | Constraints                     | Notes                                           |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ----------------------------------------------- |
| id              | String                                                                                                                                                | PK                              |                                                 |
| ownerUserId     | String                                                                                                                                                | FK → User.id                    |                                                 |
| purpose         | Enum (`avatar`, `listing_photo`, `shop_photo`, `licence`, `id_card`, `review_photo`, `return_photo`, `rider_issue_photo`, `csv_import`, `export_zip`) |                                 |                                                 |
| private         | Boolean                                                                                                                                               | default true                    | Only signed URLs for private (FR-247)           |
| detectedMime    | String                                                                                                                                                | from magic bytes, not extension | FR-238                                          |
| sizeBytes       | Int                                                                                                                                                   | per purpose limit               |                                                 |
| storageKey      | String                                                                                                                                                | unique                          | Object storage key, not a public URL            |
| status          | Enum (`uploading`, `scanning`, `ready`, `rejected`, `purged`)                                                                                         |                                 |                                                 |
| scanResult      | Enum (`pending`, `clean`, `infected`, `error`)                                                                                                        |                                 | FR-239                                          |
| checksumSha256  | String                                                                                                                                                |                                 | Duplicate and resume detection (FR-242)         |
| exifStripped    | Boolean                                                                                                                                               |                                 | FR-245                                          |
| referencedCount | Int                                                                                                                                                   | default 0                       | Keeps files used by orders or disputes (FR-246) |
| deletedAt       | DateTime?                                                                                                                                             |                                 | Soft delete                                     |
| expiresAt       | DateTime?                                                                                                                                             |                                 | For export links (48 h)                         |

Index: (`ownerUserId`, `status`), (`checksumSha256`).

Upload flow: `POST /uploads` creates the row (`uploading`) and returns a signed PUT URL. The app uploads to storage directly (resumable). `POST /uploads/:id/complete` moves it to `scanning`; a job checks magic bytes, size, strips EXIF, scans, makes sizes, then sets `ready` or `rejected`. Only `ready` uploads can be linked to a listing, shop, return or profile (doc 8 F-47).

### 4.2.7 Ordering

**Cart**: `id`, `userId` (unique), `shopId?` (the one merchant, FR-125), `updatedAt`, `version`.

**Quote**: `id`, `userId`, `cartId`, `cartVersion`, `payloadJson` (lines, prices, fees, totals, warnings), `expiresAt` (10 minutes), `createdAt`. Used once by `POST /orders`.

**CartItem**: `id`, `cartId`, `listingId`, `variantId?`, `quantity` (≥ 1), `addedAt`. Unique (`cartId`, `listingId`, `variantId`).

**Order**

| Field                                                       | Type                        | Constraints                                    | Notes                                                                                                                 |
| ----------------------------------------------------------- | --------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| id                                                          | String                      | PK                                             |                                                                                                                       |
| orderNumber                                                 | String                      | unique, human-readable (e.g. `MG-250101-0001`) |                                                                                                                       |
| customerId                                                  | String                      | FK → User.id, restrict                         |                                                                                                                       |
| shopId                                                      | String                      | FK → Shop.id, restrict                         |                                                                                                                       |
| cityId                                                      | String                      | FK                                             | NFR-12                                                                                                                |
| fulfilment                                                  | Enum (`delivery`, `pickup`) |                                                | FR-130                                                                                                                |
| addressSnapshot                                             | Json                        | required for delivery                          | Copy at order time                                                                                                    |
| itemsSubtotalSantim                                         | Int                         | ≥ 0                                            | Server computed (FR-128). Sum of **original** line prices × quantity (before discount). SRS calls this "items total". |
| discountSantim                                              | Int                         | ≥ 0                                            | Listing discounts (merchant-funded)                                                                                   |
| promoDiscountSantim                                         | Int                         | ≥ 0, default 0                                 | Promo code amount (FR-146). Who pays is D-47: the platform (`promo_expense`).                                         |
| deliveryFeeSantim                                           | Int                         | ≥ 0                                            | Zone table (FR-129)                                                                                                   |
| grandTotalSantim                                            | Int                         | = items − discount − promo + delivery          | CHECK (FR-128)                                                                                                        |
| paymentMethod                                               | Enum (`cod`, `telebirr`)    |                                                |                                                                                                                       |
| status                                                      | Enum OrderStatus            | see 4.4                                        |                                                                                                                       |
| handedOverAt                                                | DateTime?                   |                                                | Merchant hand-over to rider (FR-153), needed before `picked_up` (FR-166)                                              |
| readyForPickupAt                                            | DateTime?                   |                                                | Pickup orders (FR-287)                                                                                                |
| commissionBpsSnapshot                                       | Int                         |                                                | Rate at placement (0 in trial). Payouts use this, never the current shop rate (FR-215).                               |
| deliveryZoneId                                              | String?                     | FK → DeliveryZone                              | Zone used for the fee                                                                                                 |
| configSnapshot                                              | Json                        |                                                | Ids of the ConfigVersion rows used (merchant window, return window, COD limit)                                        |
| legalHold                                                   | Boolean                     | default false                                  | FR-260 ("user or order")                                                                                              |
| placedAt, acceptedAt, deliveredAt, completedAt, cancelledAt | DateTime?                   |                                                | Delivery time = `deliveredAt − acceptedAt` (FR-179)                                                                   |
| responseDeadlineAt                                          | DateTime?                   |                                                | Merchant window (FR-149)                                                                                              |
| cancelReason                                                | Enum?                       |                                                |                                                                                                                       |
| isAssisted                                                  | Boolean                     | default false                                  | FR-220                                                                                                                |
| assistedById                                                | String?                     | FK → User.id                                   |                                                                                                                       |
| idempotencyKey                                              | String                      | unique together with customerId                | FR-136                                                                                                                |
| promoCodeId                                                 | String?                     | FK                                             | FR-146                                                                                                                |
| version                                                     | Int                         |                                                | NFR-15                                                                                                                |

Check constraints: `grandTotalSantim = itemsSubtotalSantim - discountSantim - promoDiscountSantim + deliveryFeeSantim` and `grandTotalSantim >= 0`. `fulfilment = 'delivery'` requires `addressSnapshot` not null.

**OrderItem**: `id`, `orderId`, `listingId`, `variantId?`, `partNameSnapshot`, `brandSnapshot`, `conditionSnapshot`, `unitPriceSantim`, `quantity`, `lineTotalSantim` (= unit × quantity). Snapshots are copied so later edits never change old orders (FR-215).

**PickupCode** (FR-287): `orderId` (PK), `codeHash`, `codeEncrypted` (buyer screen only), `attempts`, `lockedAt?`, `issuedAt`, `usedAt?`.

**PromoCode** (FR-146): `id`, `code` (unique, case-insensitive), `kind` (`fixed`, `percent`), `valueSantimOrBps`, `maxDiscountSantim?`, `minOrderSantim?`, `startsAt`, `endsAt`, `maxUses?`, `perUserLimit` (default 1), `fundedBy` (`platform`, `merchant`; D-47), `shopId?`, `isActive`. **PromoRedemption**: `promoCodeId`, `userId`, `orderId` (unique), `amountSantim`, `createdAt`. Released if the order is cancelled before acceptance.

**OrderStatusHistory**: `id`, `orderId`, `fromStatus`, `toStatus`, `actorType` (`customer`, `merchant`, `rider`, `admin`, `system`, `agent`), `actorId?`, `reason?`, `createdAt`. Append only (FR-156).

### 4.2.8 Money

**Payment**

| Field             | Type                                                                            | Constraints          | Notes                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------- |
| id                | String                                                                          | PK                   |                                                                                                                  |
| orderId           | String                                                                          | FK → Order.id        |                                                                                                                  |
| method            | Enum (`telebirr`, `cod`)                                                        |                      |                                                                                                                  |
| amountSantim      | Int                                                                             | > 0                  |                                                                                                                  |
| status            | Enum (`pending`, `paid`, `failed`, `expired`, `refunded`, `partially_refunded`) |                      | FR-135                                                                                                           |
| providerRef       | String?                                                                         | unique when not null | Provider transaction id                                                                                          |
| providerStatusRaw | String?                                                                         |                      | For support, no secrets                                                                                          |
| paidAt            | DateTime?                                                                       |                      |                                                                                                                  |
| providerFeeSantim | Int?                                                                            | ≥ 0                  | Telebirr fee for this payment, from the provider response or the fee table in config. Paid by Meda Garage (D-6). |
| expiresAt         | DateTime?                                                                       |                      | Pending limit (SC-25)                                                                                            |
| version           | Int                                                                             |                      |                                                                                                                  |

Constraint: only one payment row with status `paid` per order (partial unique index). COD payments are created as `pending` and become `paid` when cash is recorded (see CashEntry).

**PaymentEvent**: `id`, `paymentId?`, `provider`, `providerEventId` (unique with provider), `signatureValid` (Boolean), `payloadHash`, `receivedAt`, `processedAt?`. Unique (`provider`, `providerEventId`). Used for replay protection (NFR-26).

**Refund**: `id`, `orderId`, `paymentId`, `amountSantim`, `reason`, `status` (`requested`, `processing`, `succeeded`, `failed`, `exception`), `attemptCount` (max 3, FR-144), `nextAttemptAt?`, `providerRef?`, `requestedById`, `approvedById?` (four-eyes, FR-228), `createdAt`. CHECK: `amountSantim <= payment.amountSantim` (enforced in service and in a trigger).

**LedgerEntry** (double-entry)

| Field        | Type                                                                                                                                                                                                                                        | Constraints  | Notes                                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id           | String                                                                                                                                                                                                                                      | PK           |                                                                                                                                                                                                |
| entryGroupId | String                                                                                                                                                                                                                                      | index        | All lines of one event share it                                                                                                                                                                |
| account      | Enum (`customer_receivable`, `merchant_payable`, `merchant_receivable`, `platform_revenue`, `promo_expense`, `payment_fee_expense`, `rider_cash_held`, `cash_discrepancy`, `platform_cash_clearing`, `refund_payable`, `provider_clearing`) |              | `merchant_receivable` holds negative net payouts carried forward; `cash_discrepancy` holds COD differences (doc 8 F-28); `payment_fee_expense` holds Telebirr fees, paid by Meda Garage (D-6). |
| direction    | Enum (`debit`, `credit`)                                                                                                                                                                                                                    |              |                                                                                                                                                                                                |
| amountSantim | BigInt                                                                                                                                                                                                                                      | > 0          |                                                                                                                                                                                                |
| merchantId   | String?                                                                                                                                                                                                                                     | FK → Shop.id |                                                                                                                                                                                                |
| riderId      | String?                                                                                                                                                                                                                                     | FK           |                                                                                                                                                                                                |
| orderId      | String?                                                                                                                                                                                                                                     | FK           |                                                                                                                                                                                                |
| reason       | Enum (`sale`, `commission`, `refund`, `return_adjustment`, `payout`, `cash_in`, `cash_deposit`, `provider_fee`, `correction`)                                                                                                               |              |                                                                                                                                                                                                |
| createdAt    | DateTime                                                                                                                                                                                                                                    |              |                                                                                                                                                                                                |

CHECK per `entryGroupId`: sum of debits = sum of credits (enforced in service, checked by daily job, NFR-14). Append only. Corrections are new entries (reason `correction`).

Idempotency: `entryGroupId` is built from the business event, not random, for example `payment_paid:<paymentId>`, `cash_in:<cashEntryId>`, `refund:<refundId>`, `payout:<payoutId>`. Unique (`entryGroupId`, `account`, `direction`) stops a retried handler from posting the same event twice (DB-27).

Telebirr money (D-6): Meda Garage pays the Telebirr fee; the merchant's amount is never reduced by it. The money arrives at transaction time, so on `paid`: debit `provider_clearing` (amount), credit `customer_receivable`; and debit `payment_fee_expense`, credit `provider_clearing` (fee). Commission is still computed on the items amount (D-24). Finance reconciles `provider_clearing` daily against the Telebirr statement (NFR-14).

**Payout**: `id`, `batchId`, `shopId`, `grossSantim`, `commissionSantim`, `adjustmentSantim` (can be negative), `carriedForwardSantim` (≤ 0, amount moved to `merchant_receivable` when net would be negative), `belowMinimumSantim` (≥ 0, a positive net below the minimum payout that is carried to the next batch instead of paid, FR-291, D-26), `netSantim` (≥ 0; 0 when carried), `status` (`queued`, `approved`, `sent`, `failed`, `exception`, `carried_forward`), `attemptCount`, `providerRef?`, `paidAt?`. Unique (`batchId`, `shopId`). A `carried_forward` row is never exported; the next batch adds its amount and the merchant gets a notification (FR-291).

**PayoutBatch**: `id`, `periodFrom`, `periodTo`, `status` (`draft`, `pending_approval`, `approved`, `exported`, `completed`), `totalNetSantim`, `createdById`, `approvedById?` (must differ from creator when above limit, FR-228), `approvedAt?`, `exportedAt?`, `fourEyesLimitSnapshot` (copied from config when the batch is built). Rule: `approvedById <> createdById` when `totalNetSantim > fourEyesLimitSnapshot`. A plain CHECK cannot read config, so the batch stores the limit and a trigger enforces the rule.

**CashEntry**: `id`, `orderId`, `riderId`, `expectedSantim`, `collectedSantim`, `discrepancyReason?`, `recordedAt`. Unique (`orderId`). CHECK: if `collectedSantim <> expectedSantim` then `discrepancyReason` not null (FR-169).

**CashDeposit**: `id`, `riderId`, `amountSantim`, `depositedAt`, `recordedById`, `reference`. Unique (`riderId`, `reference`).

**MerchantReport**: `id`, `shopId`, `periodMonth` (YYYY-MM), `gmvSantim`, `commissionSantim`, `payoutSantim`, `generatedAt`. Unique (`shopId`, `periodMonth`).

### 4.2.9 Delivery

**Rider**

| Field                                  | Type                                            | Constraints          | Notes                      |
| -------------------------------------- | ----------------------------------------------- | -------------------- | -------------------------- |
| id                                     | String                                          | PK                   |                            |
| userId                                 | String                                          | unique, FK → User.id |                            |
| nationalIdEncrypted                    | Bytes                                           |                      | FR-160                     |
| vehicleType                            | Enum                                            |                      |                            |
| licenceNumberEncrypted                 | Bytes?                                          |                      |                            |
| guarantorName, guarantorPhoneEncrypted |                                                 |                      | FR-160                     |
| depositSantim                          | Int                                             | ≥ 0                  |                            |
| cashLimitSantim                        | Int                                             | default from config  | FR-171                     |
| status                                 | Enum (`pending`, `active`, `suspended`, `left`) |                      |                            |
| availability                           | Enum (`offline`, `online`, `on_job`)            |                      | FR-161                     |
| currentDeliveryId                      | String?                                         | unique when not null | One active job (FR-163)    |
| lastLat, lastLng, lastLocationAt       |                                                 |                      | Only while online (FR-173) |

**Delivery**: created when the merchant accepts a **delivery** order (pickup orders have none), with `status = offered` and `riderId = null`. Fields: `id`, `orderId` (unique), `riderId?`, `status` (`offered`, `assigned`, `arrived_shop`, `picked_up`, `arrived_buyer`, `delivered`, `unreachable`, `returning_to_shop`, `returned_to_shop`, `cancelled`), `riderFeeSantim` (what the rider earns, FR-178; separate from the customer's delivery fee), `pickupAddressSnapshot`, `dropAddressSnapshot`, `distanceMeters`, `feeSantim`, `codAmountSantim`, `assignedAt`, `pickedUpAt?`, `deliveredAt?`, `version`. Unique (`orderId`) so one delivery per order.

**DeliveryOffer**: `id`, `deliveryId`, `riderId`, `status` (`sent`, `accepted`, `declined`, `expired`, `withdrawn`), `sentAt`, `expiresAt` (2 min), `respondedAt?`. Unique (`deliveryId`, `riderId`).

**DeliveryCode**: `deliveryId` (PK), `codeHash` (to check the code), `codeEncrypted` (so the buyer's own order screen can show it, FR-288; no other endpoint reads it), `attempts` (Int, default 0), `lockedAt?`, `issuedAt`, `reissueCount`, `unlockedByCallCenterId?`. Lock when `attempts >= 5` (FR-167). A re-issue replaces both values; the old code stops working.

**DeliveryEvent**: `id`, `deliveryId`, `fromStatus`, `toStatus`, `actorId`, `clientOccurredAt` (from app), `serverReceivedAt`, `queuedOffline` (Boolean), `reason?`. Ordered by `clientOccurredAt` only within the same delivery. Accepted only in allowed order (FR-165).

**RiderIssue** (FR-180): `id`, `deliveryId`, `riderId`, `kind` (`shop_not_ready`, `part_damaged`, `accident`, `wrong_address`, `other`), `note?`, `photoUploadId?`, `status` (`open`, `handled`), `handledById?`, `createdAt`.

**RiderShift**: `id`, `riderId`, `startedAt`, `endedAt?`. Only one open shift per rider (partial unique).

### 4.2.10 Config

**DeliveryZone**: `id`, `cityId`, `name`, `polygon` (PostGIS `geometry(Polygon, 4326)` or GeoJSON text), `baseFeeSantim`, `perKmFeeSantim`, `versionId` (FK → ConfigVersion), `isActive`. Index with GIST on `polygon`. (The earlier `codLimitSantim` field is removed: COD limits come from ConfigVersion only, by customer tier, D-44.)

**ConfigVersion**: `id`, `key` (e.g. `commission.default`, `timeouts.merchant_response`, `returns.window_hours`, `cod.limit.new_user`), `valueJson`, `effectiveAt`, `createdById`, `reason`, `supersededAt?`. Unique (`key`, `effectiveAt`). Orders read the version that was effective when the order was placed (FR-215). Store the chosen version id on the order where it matters (commission rate and delivery fee).

**FeatureFlag**: `key` (e.g. `p2.garage_booking`), `cityId`, `role?`, `enabled`, `updatedById`, `updatedAt`. Unique (`key`, `cityId`, `role`).

**Announcement**: `id`, `messageEn`, `messageAm`, `kind` (`banner`, `maintenance`), `startsAt`, `endsAt`, `createdById`.

**City**: `id`, `name`, `isLive`. One row in P1 (Addis Ababa).

### 4.2.11 Returns, trust and notify

**Return**: `id`, `orderId`, `customerId`, `reason` (enum), `status` (`requested`, `merchant_responding`, `admin_review`, `approved_refund`, `approved_exchange`, `rejected`, `collecting`, `received`, `closed`), `windowEndsAt`, `createdAt`, `version`. Unique (`orderId`) for the first return; disputes use `Dispute`.

Return extra fields: `merchantResponseDueAt` (created + 12 h, FR-185), `merchantRespondedAt?`, `merchantComment?`, `refundTelebirrNumberEncrypted?` (COD refunds, FR-189), `receivedByMerchantAt?`, `receivedCondition?` (FR-187).

**ReturnEvidence**: `id`, `returnId`, `side` (`customer`, `merchant`), `uploadId?`, `comment?`, `createdById`, `createdAt`. Private files (FR-247 pattern).

**ReturnDecision**: `id`, `returnId`, `decision` (`refund`, `exchange`, `reject`), `amountSantim?`, `reason` (required, non-empty), `decidedById`, `decidedAt`. Append only.

**Dispute**: `id`, `returnId`, `raisedById`, `status` (`open`, `decided`, `closed`), `finalDecisionId?`. Maximum one dispute per return (CHECK via unique (`returnId`)).

**Review**: `id`, `orderId`, `authorId`, `targetId`, `direction` (`customer_to_shop`, `customer_to_rider`, `shop_to_customer`), `rating` (1 to 5), `comment` (max 500), `status` (`published`, `held`, `hidden`), `editableUntil`, `createdAt`. Unique (`orderId`, `direction`). CHECK: `rating BETWEEN 1 AND 5`.

**ReviewReply**: `reviewId` (unique), `shopId`, `body`, `createdAt`. One per review (FR-195).

**Report**: `id`, `reporterId`, `targetType` (`user`, `shop`, `listing`, `review`), `targetId`, `reason`, `note?`, `status` (`open`, `reviewing`, `actioned`, `dismissed`), `createdAt`.

**UserBlock** (FR-057): `blockerId`, `blockedId`, `createdAt`. Unique (`blockerId`, `blockedId`). Dispatch and assignment skip blocked pairs.

**DeviceToken** (FR-200): `id`, `userId`, `sessionId?`, `platform` (`android`, `ios`, `web`), `token` (unique), `appVersion`, `lastSeenAt`, `revokedAt?`. Revoked on logout of that session and when the provider says the token is invalid.

**Notification**: `id`, `userId`, `category` (`orders`, `promotions`, `security`, `ratings`), `title`, `body`, `deepLink`, `readAt?`, `createdAt`, `dedupeKey` (unique per user). Index (`userId`, `readAt`).

**NotificationDelivery**: `id`, `notificationId`, `channel` (`push`, `sms`, `in_app`), `status` (`queued`, `sent`, `delivered`, `failed`, `opened`), `providerRef?`, `attempt`, `updatedAt`. No message body stored here.

**NotificationPreference**: `userId`, `category`, `channel`, `enabled` (Boolean). Unique (`userId`, `category`, `channel`). Security and critical order SMS are enforced in code and cannot be set to false (FR-055).

### 4.2.12 System, jobs, audit and privacy

**Job**: `id`, `type` (`send_notification`, `payout_batch`, `import_csv`, `retention_purge`, `order_timeout`, `delivery_offer_expire`, `payment_recheck`, `stock_stale_check`, `report_build`, `data_export`, `order_complete` (delivered → completed after the return window, doc 8 F-48), `merchant_reminder` (50 % of the window, FR-151), `upload_process` (scan, EXIF, sizes), `refund_retry`, `idempotency_cleanup`, `listing_search_refresh`), `payloadJson`, `status` (`queued`, `running`, `succeeded`, `failed`, `dead`), `runAt`, `attempts`, `maxAttempts` (default 5), `lastError` (passed through `redact`, doc 8 F-46; no secrets), `lockedBy?`, `lockedUntil?`, `dedupeKey?`. Index (`status`, `runAt`). Timers such as order response deadlines are stored here, so they survive restarts (NFR-09).

**DeadLetter**: `id`, `jobId`, `failedAt`, `resolvedById?`, `resolvedAt?`. Alerts fire when rows are created (NFR-10, NFR-62).

**IdempotencyKey**: `id`, `userId`, `key` (client UUID), `route` (e.g. `POST /orders`), `requestHash`, `responseStatus`, `responseBody` (Json, sanitised), `createdAt`, `expiresAt` (24 hours). Unique (`userId`, `key`). Same key + different body = 422 (see doc 5).

**AuditLog**: `id`, `occurredAt`, `actorId?`, `actorRole?`, `action` (string, e.g. `merchant.approve`), `entityType`, `entityId`, `beforeJson?`, `afterJson?`, `reason?`, `ip`, `deviceId?`, `requestId`. Append only. The app's database role has INSERT and SELECT only on this table, no UPDATE or DELETE (FR-217). Kept 5 years (FR-217). Only a separate `retention_job` role may DELETE rows older than the retention period; that role is used by the retention job and nothing else.

**CallLog**: `id`, `agentId`, `callerPhoneMasked`, `userId?`, `orderId?`, `direction` (`in`, `out`), `outcome`, `notes` (encrypted), `startedAt`, `durationSeconds`, `recordingUploadId?`.

**DataRequest**: `id`, `userId`, `kind` (`export`, `delete`), `status` (`requested`, `in_progress`, `ready`, `completed`, `blocked`, `cancelled`), `requestedAt`, `dueAt`, `completedAt?`, `blockers` (Json), `exportUploadId?`.

**ImportJob** (FR-088, doc 8 F-40): `id`, `shopId`, `uploadId`, `status` (`queued`, `running`, `succeeded`, `failed`), `totalRows`, `createdCount`, `updatedCount`, `failedCount`, `errorReportUploadId?`, `fileChecksum`, `startedAt?`, `finishedAt?`.

**SpecialOffer** (FR-102): `id`, `shopId`, `title`, `discountPercent`, `listingIds` (via join table `SpecialOfferListing`), `startsAt`, `endsAt`, `status` (`pending_approval`, `approved`, `rejected`, `ended`), `reviewedById?`.

**PartRequest** (FR-116): `id`, `customerId`, `description`, `photoUploadId?`, `vehicleSnapshot`, `status` (`open`, `matched`, `closed`), `createdAt`.

**RecentSearch** (FR-113): `id`, `userId`, `query`, `createdAt`. Keep the last 20 per user. **RecentlyViewed** (FR-114): `userId`, `listingId`, `viewedAt`. Unique (`userId`, `listingId`); keep the last 50.

**ListingSearch** (performance, NFR-01): one row per live listing with `listingId` (PK), `partId`, `shopId`, `cityId`, `searchVector`, `categoryId`, `brand`, `condition`, `vehicleModelIds` (array, verified fitment only), `displayPriceSantim`, `available` (Int), `shopLocation` (geography), `ratingAvg`, `updatedAt`. Updated in the same transaction as listing, stock and shop-state changes, or by the `listing_search_refresh` job within 60 s. Search reads only this table plus the cursor.

---

### 4.2.13 Phase 2 entities (not in the first migration)

These tables are created in a separate migration after the go decision (SRS section 7, FR-263 to FR-283). The design shows them, so they are specified now. Do not build them in P1.

| Entity          | Purpose                               | Key fields                                                                                                                                                                                                         | SRS            |
| --------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------- |
| ServiceProvider | Garage, mechanic or car-wash business | `shopId` (reuses Shop wizard), `providerType` (garage, mechanic, car_wash), `serviceModes` (pickup, self_service, mobile_on_spot), `capacityPerDay`, `acceptsUrgent`, `priceRangeMinSantim`, `priceRangeMaxSantim` | FR-263, FR-264 |
| ProviderService | One service the provider offers       | `providerId`, `serviceType` (e.g. engine, brake, electrical, interior, exterior, glass), `mode`, `durationMinutes`, `priceMinSantim`, `priceMaxSantim`                                                             | FR-264         |
| ProviderHours   | Working hours for a provider          | Same rules as ShopHours                                                                                                                                                                                            | FR-268         |
| Booking         | One service booking                   | `customerId`, `providerId`, `vehicleId`, `mode`, `scheduledAt`, `addressSnapshot?`, `status` (pending, accepted, rejected, in_progress, completed, cancelled), `responseDeadlineAt`                                | FR-266, FR-267 |
| BookingSlot     | One time slot of a provider           | `providerId`, `startsAt`, `endsAt`, `bookingId?`. Unique (`providerId`, `startsAt`) for active bookings, so double booking is impossible                                                                           | FR-268         |
| BookingReview   | Review after a completed booking      | Same rules as Review                                                                                                                                                                                               | FR-270         |
| EscrowHold      | Money held by the licensed partner    | `orderId`, `partnerRef`, `amountSantim`, `status` (held, released, disputed, refunded)                                                                                                                             | FR-271         |
| WarrantyTerm    | Warranty per part                     | `partId`, `periodMonths`, `coverageText`, `exclusionsText`, `claimProcessText`                                                                                                                                     | FR-272         |
| WarrantyClaim   | A claim against a part                | `orderId`, `partId`, `status`, evidence uploads                                                                                                                                                                    | FR-272         |
| FleetAccount    | Company account                       | `companyName`, `tin`, `approvalRules`, `creditTerms`                                                                                                                                                               | FR-278         |
| FleetMember     | A user inside a fleet account         | `fleetId`, `userId`, `role`                                                                                                                                                                                        | FR-278         |

P2 column on Order: `installerFeeSantim` (nullable, FR-274). Added in the P2 migration only.
P2 roles (added in the P2 migration): `provider_owner`, `provider_staff`, `fleet_manager`.

## 4.3 Entity relationship diagram

```mermaid
erDiagram
    USER ||--o| USER_CREDENTIAL : has
    USER ||--o{ SOCIAL_ACCOUNT : links
    USER ||--o{ SESSION : signs_in
    USER ||--o{ ROLE_ASSIGNMENT : holds
    USER ||--o{ CONSENT : accepts
    POLICY_DOCUMENT ||--o{ CONSENT : versions
    USER ||--o{ ADDRESS : saves
    USER ||--o{ VEHICLE : owns
    USER ||--o| CART : has
    SHOP ||--o{ SHOP_STAFF : staffed_by
    USER ||--o{ SHOP_STAFF : works_in
    SHOP ||--o{ SHOP_DOCUMENT : provides
    SHOP ||--o{ SHOP_PHOTO : shows
    SHOP ||--o{ PAYOUT_ACCOUNT : pays_to
    SHOP ||--o{ LISTING : sells
    PART ||--o{ LISTING : offered_as
    PART ||--o{ FITMENT : fits
    VEHICLE_MODEL ||--o{ FITMENT : matched_by
    LISTING ||--o{ LISTING_VARIANT : has
    LISTING ||--o{ LISTING_PHOTO : shows
    LISTING ||--o{ LISTING_HISTORY : logs
    CART ||--o{ CART_ITEM : contains
    LISTING ||--o{ CART_ITEM : added_as
    USER ||--o{ ORDER : places
    SHOP ||--o{ ORDER : receives
    ORDER ||--o{ ORDER_ITEM : contains
    ORDER ||--o{ ORDER_STATUS_HISTORY : tracks
    ORDER ||--o{ PAYMENT : paid_by
    PAYMENT ||--o{ REFUND : refunded_by
    ORDER ||--o| DELIVERY : fulfilled_by
    RIDER ||--o{ DELIVERY : carries
    DELIVERY ||--o{ DELIVERY_OFFER : offered_as
    DELIVERY ||--|| DELIVERY_CODE : secured_by
    DELIVERY ||--o{ DELIVERY_EVENT : records
    ORDER ||--o| CASH_ENTRY : collected_as
    RIDER ||--o{ CASH_DEPOSIT : deposits
    ORDER ||--o{ REVIEW : rated_by
    ORDER ||--o| RETURN : returned_as
    RETURN ||--o{ RETURN_DECISION : decided_by
    RETURN ||--o| DISPUTE : challenged_by
    SHOP ||--o{ PAYOUT : earns
    PAYOUT_BATCH ||--o{ PAYOUT : groups
    SHOP ||--o{ LEDGER_ENTRY : moves
    USER ||--o{ NOTIFICATION : receives
    NOTIFICATION ||--o{ NOTIFICATION_DELIVERY : sent_via
    USER ||--o{ DATA_REQUEST : asks
    USER ||--o{ AUDIT_LOG : acts_in
```

The diagram shows the main links. Full field lists are in 4.2. `ORDER_ITEM`, `LISTING_HISTORY` and others are shown in the table list.

---

## 4.4 Enums and state machines

### OrderStatus

| Status             | Meaning                                                         |
| ------------------ | --------------------------------------------------------------- |
| `awaiting_payment` | Telebirr started, not paid yet (SC-25)                          |
| `placed`           | Paid or COD; waiting for merchant                               |
| `accepted`         | Merchant accepted; stock is still reserved from placement (D-5) |
| `rejected`         | Merchant rejected; reservation released                         |
| `ready_for_pickup` | Pickup order packed and waiting for the customer (FR-287)       |
| `delivery_failed`  | Rider could not deliver; part going back to the shop (FR-168)   |
| `cancelled`        | Cancelled by customer, timeout, payment failure or admin        |
| `rider_assigned`   | Rider accepted the job                                          |
| `picked_up`        | Rider has the part                                              |
| `delivered`        | Buyer gave the code (or Ops override)                           |
| `completed`        | Return window passed with no open return; money can be released |
| `return_requested` | A return is open                                                |
| `returned`         | Part is back at the merchant                                    |
| `refunded`         | Money returned to buyer                                         |
| `disputed`         | Dispute open                                                    |

**Allowed transitions (API rejects anything else, FR-155):**

| From               | To                 | Who                                                                                     |
| ------------------ | ------------------ | --------------------------------------------------------------------------------------- |
| (new)              | `awaiting_payment` | customer (Telebirr)                                                                     |
| (new)              | `placed`           | customer (COD) or system after Telebirr paid                                            |
| `awaiting_payment` | `placed`           | system (provider paid)                                                                  |
| `awaiting_payment` | `cancelled`        | system (timeout or failed)                                                              |
| `placed`           | `accepted`         | merchant                                                                                |
| `placed`           | `rejected`         | merchant                                                                                |
| `placed`           | `cancelled`        | customer (before accept), system (timeout), admin                                       |
| `accepted`         | `rider_assigned`   | rider or ops (delivery orders)                                                          |
| `accepted`         | `ready_for_pickup` | merchant (pickup orders)                                                                |
| `accepted`         | `cancelled`        | admin (with fee rule)                                                                   |
| `ready_for_pickup` | `delivered`        | merchant (needs customer's pickup code, FR-287)                                         |
| `ready_for_pickup` | `cancelled`        | admin (customer never came; policy)                                                     |
| `rider_assigned`   | `picked_up`        | rider (needs hand-over, FR-166)                                                         |
| `rider_assigned`   | `cancelled`        | admin (with reason; delivery cancelled, Ops notified, FR-176)                           |
| `picked_up`        | `delivered`        | rider (needs code)                                                                      |
| `picked_up`        | `delivery_failed`  | ops (buyer unreachable, decision "return to merchant", FR-168)                          |
| `delivery_failed`  | `cancelled`        | system (after merchant confirms the part is back; reservation released; refund if paid) |
| `delivered`        | `completed`        | system (after window, no open return)                                                   |
| `delivered`        | `return_requested` | customer (inside window)                                                                |
| `return_requested` | `returned`         | system (after merchant receipt)                                                         |
| `returned`         | `refunded`         | system (after decision)                                                                 |
| `return_requested` | `completed`        | system (return rejected)                                                                |
| `return_requested` | `disputed`         | customer or merchant (after the first decision)                                         |
| `disputed`         | `refunded`         | system (final decision: refund)                                                         |
| `disputed`         | `completed`        | system (final decision: reject)                                                         |

Removed in v1.1: `completed → return_requested`. A completed order is past the return window by definition (D-38). Exchange decisions are handled manually in P1 (D-29): the order goes to `completed` and Ops create a new zero-price order.

### DeliveryStatus (rider steps, FR-165)

`offered` → `assigned` → `arrived_shop` → `picked_up` → `arrived_buyer` → `delivered`. Side states: `unreachable` (after 10 min and 3 calls, FR-168) → `returning_to_shop` → `returned_to_shop` (Ops decision), `cancelled`. No skipping, no going back.

### ShopStatus

`draft` (wizard not finished, or field-agent profile without merchant consent, UC-17) → `pending_verification` → `verified` → (`suspended` ↔ `verified`), (`closed` ↔ `open` toggle is separate). `pending_verification` → `info_requested` → `pending_verification` (FR-072 "request more info"). Also `rejected` → `pending_verification` (resubmit, FR-073). `deleted` only after settlement (section 6.1 of SRS).

### ListingStatus

`draft` → `live` ↔ `hidden`; `live` → `archived` → `live` (restore); `live` → `auto_hidden` (21 days stale, FR-095) → `live` after confirm; `suspended` by Admin only (FR-099).

### RiderAvailability

`offline` ↔ `online` ↔ `on_job`. Going offline while `on_job` is blocked and asks for a reason (FR-176).

### Payment status

`pending` → `paid` | `failed` | `expired`. `paid` → `refunded` or `partially_refunded`. No way back from `failed` or `expired` to `paid` except by a new payment. A late provider success on an expired order creates an automatic refund (SC-25).

---

## 4.5 Constraints the database must enforce (not just the app)

Hand-written SQL migrations hold these. Prisma cannot express all of them, so they go in migration files and are tested with a real Postgres database (doc 9, section 9.3.7).

| ID    | Constraint                                                                                                                                                                                                                                | Why                          |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| DB-01 | Only one active delivery per rider (`Rider.currentDeliveryId` unique when set)                                                                                                                                                            | FR-163, no two active jobs   |
| DB-02 | Only one delivery per order (`Delivery.orderId` unique)                                                                                                                                                                                   | FR-163                       |
| DB-03 | Only one `paid` payment per order (partial unique)                                                                                                                                                                                        | FR-136, no double charge     |
| DB-04 | `Order.idempotencyKey` unique per customer                                                                                                                                                                                                | FR-136                       |
| DB-05 | `grandTotalSantim = items − discount − promo + delivery`, and ≥ 0                                                                                                                                                                         | FR-128                       |
| DB-06 | `Listing.quantity >= 0`; `reservedQuantity >= 0`; reserved ≤ total                                                                                                                                                                        | NFR-15, SC-27                |
| DB-07 | Unique (`shopId`, `partId`, `condition`) for non-archived listings                                                                                                                                                                        | FR-089                       |
| DB-08 | Unique (`orderId`, `direction`) on Review; rating between 1 and 5                                                                                                                                                                         | FR-192, FR-193               |
| DB-09 | One open RiderShift per rider                                                                                                                                                                                                             | FR-161                       |
| DB-10 | One active role per user per role (partial unique)                                                                                                                                                                                        | FR-035                       |
| DB-11 | `AuditLog` role has INSERT and SELECT only                                                                                                                                                                                                | FR-217                       |
| DB-12 | `LedgerEntry` balances per `entryGroupId` (checked in a deferred constraint or daily job)                                                                                                                                                 | NFR-14                       |
| DB-13 | `Refund.amountSantim <= Payment.amountSantim`                                                                                                                                                                                             | Money safety                 |
| DB-14 | `CashEntry` with mismatch must have a reason                                                                                                                                                                                              | FR-169                       |
| DB-15 | `ShopHours.closesAt > opensAt` unless `is24h`                                                                                                                                                                                             | FR-068                       |
| DB-16 | `Address`: one default per user                                                                                                                                                                                                           | FR-133                       |
| DB-17 | Unique (`provider`, `providerUserId`) on SocialAccount                                                                                                                                                                                    | FR-018                       |
| DB-18 | `PaymentEvent` unique (`provider`, `providerEventId`)                                                                                                                                                                                     | NFR-26 replay protection     |
| DB-19 | `Notification.dedupeKey` unique per user                                                                                                                                                                                                  | No duplicate alerts          |
| DB-20 | No hard delete of Order, Payment, LedgerEntry, Payout, AuditLog, Consent. Enforced by `REVOKE DELETE` from the app role and a `BEFORE DELETE` trigger that raises an error. Only the `retention_job` role can delete rows past retention. | NFR-39, FR-217               |
| DB-21 | Foreign keys from User use `ON DELETE RESTRICT`; user deletion is a purge job, not a cascade                                                                                                                                              | FR-046                       |
| DB-22 | `CashEntry.orderId` unique                                                                                                                                                                                                                | FR-169                       |
| DB-23 | `PromoRedemption.orderId` unique; per-user limit checked in the same transaction                                                                                                                                                          | FR-146                       |
| DB-24 | `User.phoneBlindIndex` unique (not the encrypted phone)                                                                                                                                                                                   | FR-012                       |
| DB-25 | `DeviceToken.token` unique                                                                                                                                                                                                                | FR-200                       |
| DB-26 | Payout batch four-eyes rule (trigger using `fourEyesLimitSnapshot`)                                                                                                                                                                       | FR-228                       |
| DB-27 | `LedgerEntry` unique (`entryGroupId`, `account`, `direction`)                                                                                                                                                                             | NFR-14, no double posting    |
| DB-28 | `StockMovement` unique (`orderItemId`, `kind`) for `reserve`, `release`, `consume`, `restock`; unique (`returnId`, `orderItemId`) for `return_restock`                                                                                    | D-37, no double stock change |

---

## 4.6 Indexes

Add an index only for a real query. Each index below names the query it supports.

| Table           | Index                                                                                                                   | Query it supports                           |
| --------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Listing         | (`shopId`, `status`)                                                                                                    | Merchant dashboard lists                    |
| Listing         | (`partId`, `status`, `priceSantim`)                                                                                     | Compare the same part across shops (FR-111) |
| Listing         | (`status`, `lastConfirmedAt`)                                                                                           | Stale stock job (FR-095)                    |
| Fitment         | (`vehicleModelId`, `partId`)                                                                                            | "Fits your vehicle" filter (FR-108)         |
| Part            | GIN on `searchVector` (tsvector) plus trigram on `name`                                                                 | Text search with typos (FR-105)             |
| Part            | (`categoryId`, `status`)                                                                                                | Category pages                              |
| Order           | (`customerId`, `placedAt` desc)                                                                                         | Customer order history (FR-141)             |
| Order           | (`shopId`, `status`, `placedAt`)                                                                                        | Merchant "New Order" list                   |
| Order           | (`status`, `responseDeadlineAt`)                                                                                        | Timeout job                                 |
| Order           | unique (`orderNumber`)                                                                                                  | Order lookup by number (FR-154)             |
| Delivery        | (`riderId`, `status`)                                                                                                   | Rider's current job                         |
| Delivery        | (`status`, `assignedAt`)                                                                                                | Dispatch desk and escalation (FR-175)       |
| DeliveryZone    | GIST on `polygon`                                                                                                       | Address-in-zone check (FR-131)              |
| Job             | (`status`, `runAt`)                                                                                                     | Worker pickup                               |
| LedgerEntry     | (`merchantId`, `createdAt`)                                                                                             | Merchant statement (FR-103)                 |
| LedgerEntry     | (`entryGroupId`)                                                                                                        | Balance check                               |
| Payout          | (`batchId`, `status`)                                                                                                   | Batch export                                |
| Notification    | (`userId`, `readAt`, `createdAt` desc)                                                                                  | Notification centre (FR-201)                |
| AuditLog        | (`entityType`, `entityId`, `occurredAt`)                                                                                | "History of this record"                    |
| AuditLog        | (`actorId`, `occurredAt`)                                                                                               | "What did this staff member do"             |
| Session         | (`userId`, `revokedAt`)                                                                                                 | Active sessions list (FR-029)               |
| OtpRequest      | (`phoneBlindIndex`, `createdAt`)                                                                                        | Per-hour send limit (FR-006)                |
| Upload          | (`checksumSha256`)                                                                                                      | Duplicate detection (FR-242)                |
| Shop            | GIST on `location`                                                                                                      | Distance filter and sort (FR-107, FR-110)   |
| ListingSearch   | GIN on `searchVector`; GIN on `vehicleModelIds`; GIST on `shopLocation`; (`cityId`, `categoryId`, `displayPriceSantim`) | Search with filters (NFR-01)                |
| Order           | (`status`, `deliveredAt`)                                                                                               | Completion job (F-48)                       |
| Payment         | (`status`, `expiresAt`)                                                                                                 | Payment expiry job (SC-25)                  |
| Refund          | (`status`, `nextAttemptAt`)                                                                                             | Refund retry job (FR-144)                   |
| DeliveryOffer   | (`status`, `expiresAt`)                                                                                                 | Offer expiry job                            |
| DataRequest     | (`status`, `dueAt`)                                                                                                     | Export and deletion due dates (FR-262)      |
| IdempotencyKey  | (`expiresAt`)                                                                                                           | Cleanup job                                 |
| RefreshTokenUse | (`familyId`)                                                                                                            | Family revoke                               |
| DeviceToken     | (`userId`, `revokedAt`)                                                                                                 | Push targets                                |

Every list is paginated with a cursor (checklist 1.3). Offset pagination is not used on orders, ledger or notifications because items can move during paging (SC-17).

---

## 4.7 Deletion, retention and privacy rules

| Data                                                  | Kept for                        | After that                                        | Source         |
| ----------------------------------------------------- | ------------------------------- | ------------------------------------------------- | -------------- |
| OtpRequest                                            | 90 days                         | Delete                                            | NFR-38         |
| LoginAttempt                                          | 90 days                         | Delete                                            | NFR-38         |
| Session (revoked)                                     | 90 days                         | Delete                                            | NFR-19, NFR-38 |
| CallLog                                               | 1 year                          | Delete (recording removed earlier)                | NFR-38         |
| Order, Payment, Refund, LedgerEntry, Payout, Receipts | 7 years                         | De-identify names and phones where the law allows | NFR-38, FR-046 |
| AuditLog                                              | 5 years                         | Delete (confirm with legal)                       | FR-217         |
| Upload (licence, ID)                                  | 2 years after account closed    | Purge file and row                                | NFR-38         |
| Upload (listing photos)                               | While listing exists            | Purge after retention                             | FR-246         |
| User personal data after deletion                     | Erased or anonymised in 30 days | Keep an ID and a deletion record                  | FR-046         |

Account deletion rules:

1. Request starts a 14-day grace (`deletionRequestedAt`). Signing in cancels it.
2. At the end of the grace, the job checks blockers (`DataRequest.blockers`): unpaid payouts, cash owed, open disputes, active deliveries.
3. If blocked, the request stays `blocked` and the user is told why (FR-047).
4. If clear, the job anonymises the user row (name, phone, email set to tombstone values), removes avatar and addresses, and writes an AuditLog entry. The user ID stays so old orders still link.
5. A legal hold (`legalHold = true`) stops steps 4 onward (FR-260).

---

## 4.8 Migration notes (for the first `prisma migrate dev` run)

- Seed data required before the app starts: one `City` (Addis Ababa), `Category` tree, the `PolicyDocument` rows at version `2026.12.1` (draft text, marked not final), the `ConfigVersion` defaults (commission 7 percent, merchant response 10 minutes, rider offer 2 minutes, return window 24 hours, COD new-user limit, rider cash limit, minimum payout amount (value to confirm, D-26), Telebirr fee table (D-6)), and at least one `Super admin` account with TOTP.
- The partial unique indexes, CHECK constraints, and the `AuditLog` role grant are not in the Prisma schema language. Write them in a hand-written SQL migration and keep the migration file in the same PR (repo rule: DB changes need a migration).
- Money columns migrate from any earlier float columns to `Int` santim. There are no earlier columns in this new project, so the migration is only the create path.
- P2 tables (4.2.13) are NOT in the first migration. They come in a later migration after the go decision.
- Run `prisma migrate deploy` (not `migrate dev`) on staging and production, using `DIRECT_URL` (Supabase direct connection, not the pooler). Never run `migrate dev` against a shared database.
- First migration on Supabase: enable `postgis` and `pg_trgm`, create the `app` schema, roles and grants, and turn Row Level Security on for every table (4.0.1).
- Test every migration on a copy of realistic seed data before pilot (checklist 5.3, the "migrations against realistic data" item).
- Migration rollback: each migration has a down script or a written forward-fix plan. The runbook is in NFR-65.

---

## 4.9 Checklist check (production documentation checklist 2026)

- [ ] Every main entity is listed and explained (checklist 1.1).
- [ ] Every record has a stable ID, timestamps, and owner where relevant (1.1, 1.5).
- [ ] Required, optional and unique fields are defined (1.1, 1.2).
- [ ] Money is integer santim and totals are server-computed (NFR-13).
- [ ] Relationships and delete behaviour are defined (1.2). Users use RESTRICT.
- [ ] Concurrent edits use `version` (1.2, NFR-15).
- [ ] Transactions are listed for multi-step changes: accept order, place order, payout batch, return decision (1.2).
- [ ] State transitions are written and enforced by the API (1.4).
- [ ] Soft delete, archive and hard delete are defined per entity (1.4, section 6.1 of SRS).
- [ ] Retention and account deletion rules are defined (1.4, NFR-38, FR-045 to FR-047).
- [ ] Backups and restore are linked to NFR-07 (1.4).
- [ ] Hashes, not plain values, for passwords, OTP codes, delivery codes and refresh tokens (1.5).
- [ ] Audit history for sensitive changes (1.5, FR-217).
- [ ] Files are a separate table with owner, type, size, storage place, status and scan result (1.6, FR-238 to FR-246).
- [ ] Integration records and webhook events are stored (1.6, PaymentEvent).
- [ ] Background jobs have retry state and a dead-letter table (1.6, NFR-10).
- [ ] Indexes match real queries (1.3). Lists use cursor pagination (1.3, SC-17).

---

## 4.10 Open decisions for this doc

**Status (29 Dec 2026):** the owner accepted every recommendation in this table. They are now decisions. Still open: the minimum payout amount (D-26, to be verified) and the Telebirr signature details (D-27, from the provider's spec).

| #    | Decision                                                                  | Recommendation                                                                                                                                                                                | Owner                 |
| ---- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| D-2  | Password hash: Argon2id or bcrypt (NFR-18 allows both)                    | Argon2id. Use bcrypt only if the team cannot run the native module in CI.                                                                                                                     | Backend lead          |
| D-5  | How stock is held: `reservedQuantity` (above) or decrement at accept only | Keep `reservedQuantity`. It prevents a second merchant or buyer from taking the same unit while payment is pending, and it fits SC-27.                                                        | Backend lead, product |
| D-6  | Telebirr settlement and fees                                              | **Decided:** Meda Garage pays the fee (`payment_fee_expense`); money arrives at transaction time.                                                                                             | Owner                 |
| D-7  | Where data is stored                                                      | **Decided for now:** Supabase (4.0.1). Legal review of the location still open; schema does not change.                                                                                       | Owner; legal later    |
| D-8  | Whether `City` is in the first release                                    | Yes, one row. Costs little and matches NFR-12.                                                                                                                                                | Product               |
| D-37 | When stock leaves `quantity`                                              | **Decided:** when the payment is confirmed (Telebirr paid, or COD cash recorded). Idempotent through `StockMovement`.                                                                         | Owner                 |
| D-26 | Minimum payout                                                            | **Decided:** below the minimum, carry to the next batch and notify (FR-291). The amount is **not decided yet, to be verified** before the first payout batch (config `payout.minimumSantim`). | Owner, finance        |
| D-38 | Review and return timing                                                  | Reviews from `delivered`; returns only from `delivered` inside the window.                                                                                                                    | Product               |
| D-44 | COD limit source                                                          | ConfigVersion by customer tier only; zone field removed.                                                                                                                                      | Finance, Ops          |
| D-47 | Who pays for promo discounts                                              | Platform (`promo_expense`); commission is on the amount before the promo.                                                                                                                     | Finance               |
