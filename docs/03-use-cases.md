# 3. Use Cases

**Project:** Meda Garage (digital marketplace for spare parts, garage services and delivery, Addis Ababa)
**Phase:** P1 for UC-01 to UC-17. P2 for UC-18 to UC-20 (section 3.3, stubs only).
**Status:** Final draft v1.2 (for review, updated with owner decisions D-37, D-39, D-6, D-26) · **Date:** 29 Dec 2026
**Depends on:** SRS section 2 (Meda Garage Requirements v0.1, IDs `FR-###`, `NFR-##`, `SC-##`)
**Feeds into:** 4. Database, 5. API, 6. Frontend, 8. Function spec, 9. Test plan

> Each use case maps to at least one functional requirement. Each use case later maps to at least one API endpoint (doc 5). Plain words are used on purpose, so someone new to the code can read this.

---

## 3.0 How to read this document

- **Phase:** P1 = MVP pilot (build now). P2 = hidden behind feature flags (FR-231) until the go decision.
- **Actors** are the roles from SRS section 0: Customer, Spare Part Supplier (Merchant), Rider, Call-center agent, Field agent, Admin/Operations, Super admin/Finance.
- **Main flow** is the happy path. **Alternate and error flows** are the failure paths. Every error path must have a test (doc 9).
- **Security and audit** rows show who can do the action, what is logged, and what must never be shown or logged. This follows the checklist section 2.2 and section 3.6.
- "Server" means the Meda Garage API. The mobile app and the web dashboards never decide money, stock, prices, or permissions alone.

---

## 3.1 Use case index

| ID    | Use case                                       | Primary actor(s)          | Phase | Main FR range                                                                                              |
| ----- | ---------------------------------------------- | ------------------------- | ----- | ---------------------------------------------------------------------------------------------------------- |
| UC-01 | Register, sign in, sign out                    | Customer, Merchant        | P1    | FR-001 to FR-017, FR-020, FR-027, FR-037, FR-250 to FR-252, FR-257                                         |
| UC-02 | Recover and manage account, security, sessions | All users                 | P1    | FR-018, FR-019, FR-021 to FR-026, FR-028 to FR-032, FR-034, FR-038 to FR-043                               |
| UC-03 | Merchant onboarding and verification           | Merchant, Admin           | P1    | FR-060 to FR-073, FR-077 to FR-080, FR-247                                                                 |
| UC-04 | Merchant manages listings and stock            | Merchant                  | P1    | FR-081 to FR-103, FR-238 to FR-246                                                                         |
| UC-05 | Search, filter and compare parts by vehicle    | Customer                  | P1    | FR-104 to FR-123                                                                                           |
| UC-06 | Place an order (cart, address, payment)        | Customer                  | P1    | FR-124 to FR-139, FR-145, FR-146, FR-287                                                                   |
| UC-07 | Merchant accepts or rejects order              | Merchant                  | P1    | FR-148 to FR-159                                                                                           |
| UC-08 | Dispatch rider and deliver with delivery code  | Rider, Ops                | P1    | FR-160 to FR-182, FR-288                                                                                   |
| UC-09 | Pay, settle cash, pay out merchant             | Customer, Rider, Finance  | P1    | FR-134, FR-135, FR-140 to FR-144, FR-169 to FR-172, FR-225 to FR-227                                       |
| UC-10 | Return and dispute                             | Customer, Merchant, Admin | P1    | FR-183 to FR-191                                                                                           |
| UC-11 | Rate, review and report                        | Customer, Merchant, Rider | P1    | FR-192 to FR-198                                                                                           |
| UC-12 | Notifications and preferences                  | All users                 | P1    | FR-050, FR-055 to FR-059, FR-200 to FR-208                                                                 |
| UC-13 | Admin operations and configuration             | Admin, Super admin        | P1    | FR-026, FR-033, FR-036, FR-049, FR-072, FR-098, FR-099, FR-122, FR-199, FR-209 to FR-218, FR-229 to FR-237 |
| UC-14 | Call-center assisted order                     | Call-center agent         | P1    | FR-219 to FR-224                                                                                           |
| UC-15 | Finance reconciliation and payouts             | Finance                   | P1    | FR-103, FR-169, FR-172, FR-225 to FR-228                                                                   |
| UC-16 | Privacy: export data, delete account           | All users                 | P1    | FR-044 to FR-048, FR-234, FR-260, FR-262                                                                   |
| UC-17 | Field agent onboards merchant                  | Field agent               | P1    | FR-074, FR-290                                                                                             |
| UC-18 | Book garage, mechanic or car-wash service      | Customer                  | P2    | FR-263 to FR-270                                                                                           |
| UC-19 | Escrow payment and warranty claim              | Customer, Merchant        | P2    | FR-271, FR-272                                                                                             |
| UC-20 | Fleet portal and bulk orders                   | Fleet manager             | P2    | FR-278                                                                                                     |

---

## 3.2 Use cases (P1)

### UC-01: Register, sign in and sign out

| Field        | Detail                                                                             |
| ------------ | ---------------------------------------------------------------------------------- |
| Actor        | Anonymous visitor (becomes Customer or Spare Part Supplier)                        |
| Phase        | P1                                                                                 |
| Precondition | The visitor has a phone that can receive SMS. The visitor is 18 or older (FR-257). |
| Trigger      | The visitor taps "Get started" and enters a mobile number.                         |
| Linked FR    | FR-001 to FR-017, FR-020, FR-027, FR-037, FR-250 to FR-252, FR-257                 |

**Main flow (phone and OTP)**

1. The visitor enters a number. The app accepts `09…`, `07…`, `+2519…` or `+2517…` and stores it as E.164 (`+251…`).
2. The visitor taps "Get OTP". The server sends a 6-digit code by SMS. The code lasts 5 minutes and works once.
3. The visitor enters the code. The 60-second resend timer runs on screen.
4. The visitor picks a role: Customer or Spare Part Supplier (FR-003).
5. The visitor sets a password (FR-010) and accepts the Terms and Privacy Policy and "I am 18 or older" (FR-250, FR-257). Each box starts unticked.
6. The server creates the account, stores each consent with its version, time, IP and device (FR-251), and starts a session.
7. Remember me: ON = 30-day session on this device. OFF = session ends after 24 h of no activity (FR-020).

**Alternate and error flows**

- Wrong number format: inline message, no SMS sent (FR-002).
- OTP sends over the limit (5 per number per hour, 10 per device per day): "try again later" with the wait time (FR-006).
- Wrong OTP 5 times: number blocked from OTP checks for 15 minutes (FR-007).
- Expired or used OTP: a distinct message and a "Resend" option (FR-008, SC-07).
- Number already registered: no second account. Show "Sign In" and "Forgot password" (FR-012, SC-08).
- Google or Facebook sign-in (FR-015, FR-016): first-time users must pick a role and verify phone by OTP before ordering, listing parts or getting alerts (FR-017). The app calls `POST /auth/social/complete` for this step (doc 5).
- Sign-in with password: after 5 wrong tries in 15 minutes, lock for 15 minutes and send an SMS to the owner (FR-024). After 3 wrong tries from one device or IP, show CAPTCHA (FR-025).
- Sign out: refresh token revoked on the server at once (FR-027). Sign out of all devices: all sessions revoked (FR-028).

**Postcondition (success):** The user has one active account, one role, a valid session, and stored consent records.

**Security and audit:** Passwords are hashed and never returned or logged (FR-011, NFR-18). OTP codes are stored only as hashes (NFR-18). Login errors do not say whether a number exists, except at registration where FR-012 requires the message. Sign-ins are written to the user's last-10 list (FR-032).

---

### UC-02: Recover and manage account, security and sessions

| Field        | Detail                                                                                        |
| ------------ | --------------------------------------------------------------------------------------------- |
| Actor        | Any signed-in or locked-out user                                                              |
| Phase        | P1                                                                                            |
| Precondition | For recovery: the user can receive SMS on the registered number.                              |
| Trigger      | "Forgot password", "Change password", "Sessions", "Change phone", "Settings", "Link account". |
| Linked FR    | FR-018, FR-019, FR-021 to FR-026, FR-028 to FR-032, FR-034, FR-038 to FR-043                  |

**Main flow (forgot password)**

1. The user enters the phone number. An OTP is sent (FR-021).
2. The user enters the OTP and a new password that passes FR-010.
3. The server sets the password, revokes all sessions (FR-022), and sends an SMS notice.

**Main flow (change phone number)**

1. The user enters the new number and confirms with OTP on the new number plus the password (FR-030).
2. The old number gets an SMS notice.

**Alternate and error flows**

- Reset OTP used twice: second use rejected (SC-11).
- Social login email matches an existing account: never auto-merge. The user must prove ownership with password or OTP first (FR-018, SC-09).
- Unlinking the last sign-in method is blocked (FR-019).
- SIM reassigned to another person (SC-05): OTP alone cannot change payout details or delete the account. Those need password or staff review. A new owner of a recycled number uses the support flow (FR-289): the old account is frozen, never transferred.
- Sessions list (FR-029): shows device, app version, last active and approximate place. The user can revoke any one.
- Optional email (FR-031): verified by a 24-hour link. Email is never required.

**Postcondition (success):** Credentials and sessions match the user's latest choice. Old sessions are revoked when required.

**Security and audit:** Each password change, phone change, session revoke and MFA change is logged to the user's security history and sends an SMS notice (FR-022, FR-030). Merchants can turn on TOTP MFA (FR-034). Admin accounts must use TOTP (UC-13).

---

### UC-03: Merchant onboarding and verification

| Field        | Detail                                                         |
| ------------ | -------------------------------------------------------------- |
| Actor        | Spare Part Supplier (Merchant); Admin (reviewer)               |
| Phase        | P1                                                             |
| Precondition | The merchant is signed in and verified by phone.               |
| Trigger      | The merchant opens "Complete your profile" from the dashboard. |
| Linked FR    | FR-060 to FR-080, FR-247, FR-253                               |

**Main flow**
The wizard has **3 steps** (D-39, "as simple as possible").

1. Step 1, Business: business name, TIN, owner name, phone (prefilled), optional email, business licence upload. Required fields block "Continue" when empty (FR-062).
2. Step 2, Shop: address, sub-city, woreda, map pin, pickup and delivery toggle (FR-065, FR-066); working days and hours, pre-filled Monday to Saturday 08:30 to 18:00, with "Accept urgent orders" and "24 hours" options (FR-067, FR-068); one shop photo (FR-069).
3. Step 3, Review and agree: a short summary with "Edit" links, then the Merchant Agreement, scrolled to the end and ticked before "Complete" turns on (FR-070, FR-253).

The first spare part and more shop photos are added from the dashboard, also while the shop waits for approval. The garage, mechanic and car-wash "Services Offered" step is P2 only. 4. Status becomes **Pending verification**. The merchant sees "We will review within [X] hours" (FR-071). 5. Admin approves. The merchant gets a push and an SMS. The Verified badge is set and the trial period starts (FR-072, FR-079).

**Alternate and error flows**

- Progress is saved per step. The user returns to the last open step (FR-061).
- Duplicate TIN: rejected and flagged for Admin review (FR-063).
- Bad licence file: clear message naming the limit and types (FR-064, FR-243).
- Admin rejects: reason shown. The merchant edits and resubmits. Old reasons stay visible (FR-073).
- Admin asks for more info: merchant gets a push and SMS.
- Field agent creates the profile for the merchant: OTP goes to the merchant's phone for consent (FR-074, UC-17).
- Key data changed after approval (licence, TIN, address): re-verification. Old data stays live until approval (FR-078).

**Postcondition (success):** The shop is Verified and visible to buyers. The trial end date is visible to the merchant.

**Security and audit:** Licence and ID files are private. Only Admin roles can open them, through signed URLs that expire in 15 minutes (FR-247). Approve and reject actions are audit-logged (FR-218). Merchant Agreement acceptance is stored with version and IP (FR-251).

---

### UC-04: Merchant manages listings and stock

| Field        | Detail                                                                                  |
| ------------ | --------------------------------------------------------------------------------------- |
| Actor        | Merchant (Owner or Staff)                                                               |
| Phase        | P1                                                                                      |
| Precondition | Shop is Verified and not suspended.                                                     |
| Trigger      | "Add Spare Part", "Bulk upload", "Availability" toggle, stock alert, or a price change. |
| Linked FR    | FR-075 to FR-103, FR-238 to FR-249                                                      |

**Main flow (add a part)**

1. Merchant takes a photo (photo-first, FR-085) or fills the form.
2. Merchant picks the part from the master catalog (autocomplete) or creates a new one. New catalog parts go to moderation (FR-084).
3. Merchant enters name, category, brand, compatible vehicles, condition (New, Used, OEM, Aftermarket), price, quantity, and optional discount 0 to 90 percent (FR-081, FR-083).
4. Photos are checked and resized (FR-241, FR-238), then scanned for viruses (FR-239) and stripped of location data (FR-245).
5. The listing goes live. Search shows it after the index update (FR-105).

**Alternate and error flows**

- Draft autosaves every 30 seconds and on exit. Drafts are hidden from buyers (FR-087).
- Bulk CSV/XLSX upload up to 2,000 rows. Good rows import. Bad rows get a row number and a reason, plus a fix-and-retry file (FR-088, SC-12).
- Same file uploaded again: existing listings are updated, not duplicated (FR-089, SC-13).
- Stock not updated for 14 days: reminder. After 21 days: auto-hidden until confirmed (FR-095, SC-14).
- Quantity reaches threshold (default 2): low-stock alert (FR-093).
- Price or discount wrong: server recomputes the displayed price (FR-083, SC-20).
- Listing has a prohibited keyword: held for moderation (FR-098).
- Archived listing can be hard-deleted only when it has no orders (FR-086).
- Shop Closed: listings hidden from search and new orders blocked (FR-075).
- Admin removes a listing: merchant is told the reason (FR-099).

**Postcondition (success):** Listing is live with correct price, stock and fitment, and the change is in its history (FR-096).

**Security and audit:** Only the shop owner or staff can edit. Price and quantity history records who changed what (FR-096). Stock changes from orders are written to listing history with the order id. (Money changes go to the ledger, NFR-14; stock is not money.)

---

### UC-05: Search, filter and compare parts by vehicle

| Field        | Detail                                                |
| ------------ | ----------------------------------------------------- |
| Actor        | Customer (signed in or guest browsing)                |
| Phase        | P1                                                    |
| Precondition | None for search. Adding to cart needs sign-in.        |
| Trigger      | Customer types in the search box or opens a category. |
| Linked FR    | FR-104 to FR-123                                      |

**Main flow**

1. Customer types text, a part number, a brand, or a category (FR-104).
2. Customer selects a saved vehicle or a one-off vehicle (FR-108). Results are filtered to compatible parts.
3. Customer sorts (relevance, price, distance, rating, newest) and filters (FR-107, FR-110).
4. Customer opens a product page. It shows photos, price with original and discounted values, stock, compatibility, merchant, reviews and tabs (FR-117).
5. Customer compares the same part across merchants (FR-111).

**Alternate and error flows**

- No results: suggestions, "relax filters" prompts and "Request this part" (FR-115, FR-116, SC-16).
- Vehicle-specific part without a selected vehicle: "Select model" warning (FR-108).
- Fit data missing: no "Fits your vehicle" badge. The customer sees that fit is unverified (FR-109, SC-18).
- Next page after items were removed: stable cursor, no duplicates or skips (FR-123, SC-17).
- Suspended shops, hidden or archived listings, and out-of-stock items never appear unless the user asks for out-of-stock (FR-123).
- Search over 2 seconds at p95 is a performance defect (FR-105, NFR-01).

**Postcondition (success):** Customer sees a correct, ranked list and can open the right product.

**Security and audit:** Shop phone and exact address are hidden until an order is accepted (FR-058). Search events are logged for analytics only with consent and without personal data (FR-237).

---

### UC-06: Place an order (cart, address, payment)

| Field        | Detail                                                                                  |
| ------------ | --------------------------------------------------------------------------------------- |
| Actor        | Customer                                                                                |
| Phase        | P1                                                                                      |
| Precondition | Signed in, phone verified, Terms accepted. At least one item in cart from one merchant. |
| Trigger      | Customer taps "Place order".                                                            |
| Linked FR    | FR-124 to FR-139, FR-145, FR-146                                                        |

**Main flow (cash on delivery)**

1. Customer opens the cart. The server re-checks price, stock and shop status and highlights any change (FR-127, SC-19).
2. Customer chooses delivery or pickup (FR-130). The delivery fee is computed from the zone table (FR-129).
3. Customer picks an address (FR-133) or uses manual entry if location is off (FR-059).
4. Summary shows items total, discount, subtotal, delivery fee and grand total. Grand total = subtotal + delivery fee, computed on the server only (FR-128, NFR-13).
5. Customer chooses Cash on delivery. Checks COD limits (FR-134).
6. Customer taps "Place order" once. The app sends an `Idempotency-Key`. Button stays disabled until the server replies (FR-136).
7. Server creates the order in state **Placed**, reserves the stock (decision D-5), and notifies the merchant (FR-148).
8. Customer sees "Order successfully created", the order number and "Track your order" (FR-137).

**Main flow (Telebirr)**

1. Steps 1 to 4 as above. Customer chooses Telebirr.
2. Server creates the order in state **Awaiting payment**, reserves the stock, commits, then asks Telebirr to start the payment (D-36). If Telebirr is slow or down, the order still exists; the app shows "We could not open Telebirr. Try again or pay on delivery" and can retry with `POST /payments/:id/start`.
3. Provider callback (signed) or server re-check sets the payment to Paid, Failed or Pending (FR-135, NFR-26).
4. Paid: order moves to **Placed** and the stock **leaves the shop's count** (D-37). If the merchant later rejects or times out, the items go back into stock and the buyer is refunded. Failed or timed-out payment: order is cancelled and the reservation is released. Still pending for the set time: auto-cancel. A later payment is refunded automatically (SC-24, SC-25).

**Alternate and error flows**

- Double tap, refresh or network drop: one order and one charge only (FR-136, SC-23). The app sends the same `Idempotency-Key` on every retry; the server returns the first result (doc 5, 5.1.3).
- The same Telebirr callback arrives twice, or the callback and the re-check arrive together: the payment and the stock change happen once only.
- Item from another merchant added: ask to replace or keep the cart (FR-125). P1 has one merchant per order.
- Address outside all zones: delivery blocked, pickup offered (FR-131, SC-35).
- Two customers buy the last unit: stock is reserved when the order is placed (D-5), so the second customer is told "out of stock" at "Place order" and is never charged (SC-27).
- Listing removed while in cart: cart shows "no longer available" and blocks that item (SC-15).
- Customer cancels before merchant accepts: no fee. Paid orders are refunded automatically (FR-138).
- Customer cancels after acceptance: handled by support, possibly with a fee set by policy (FR-139).
- Re-order from history copies items and re-checks them (FR-145).
- Promo or referral code: invalid code shows an error and does not block the order (FR-146). A valid code shows as its own line in the summary.

**Main flow (pickup at shop, FR-130, FR-287)**

1. Customer chooses Pickup. No delivery fee. The order gets a pickup code, shown only to the customer.
2. Merchant accepts, packs and taps "Ready for pickup". Customer is notified.
3. Customer arrives and shows the code. Merchant enters it. Order moves to **Delivered**. For cash payment, the merchant records the cash and the stock leaves the shop's count then (D-37). For Telebirr, the stock already left when the payment was confirmed.
4. Wrong code 5 times locks the step; the call center can unlock it.

**Postcondition (success):** One order exists in the correct state with a server-computed total, a receipt is available after completion (FR-140), and a payment or COD record exists.

**Security and audit:** Money is stored as integer santim (NFR-13). The server never trusts a total or price from the app. Payment callbacks are signature-checked, idempotent and replay-safe (NFR-26). No card data is stored. Fake-order rules apply (NFR-27).

---

### UC-07: Merchant accepts or rejects an order

| Field        | Detail                                                  |
| ------------ | ------------------------------------------------------- |
| Actor        | Merchant (Owner or Staff)                               |
| Phase        | P1                                                      |
| Precondition | Order is in state Placed. Shop is Open.                 |
| Trigger      | Push or SMS "New order", or merchant opens "New Order". |
| Linked FR    | FR-148 to FR-159                                        |

**Main flow**

1. Merchant sees the order with items, buyer name, time, delivery or pickup, distance and a countdown (mm:ss from the 10-minute window) (FR-148).
2. Merchant taps Accept. Stock was already reserved when the buyer placed the order (UC-06). Accept re-checks that the listing is still live and the shop is open (FR-152, NFR-15).
3. Order moves to **Accepted**. Buyer is notified (FR-200).
4. Merchant packs, then taps "Handed over" or enters the rider's code (FR-153). Order moves toward **Picked up** only after rider confirmation (FR-166).

**Alternate and error flows**

- Reject: merchant must choose a reason. Reserved stock is released. Buyer is refunded if paid (FR-149).
- No response within the window: auto-cancel, buyer notified and refunded, "missed order" counted (FR-150). A reminder is sent at 50 percent of the window (FR-151).
- Stock too low at accept: accept blocked, merchant asked to update stock or reject (FR-152).
- Shop closes after accept: order continues. Closing only affects new orders (SC-36, FR-075).
- Merchant acceptance rate under 80 percent: warning, and Admin sees the metric (FR-157).
- Alert continues (sound or vibration, Android foreground) until the order is opened or the window ends (FR-159).

**Postcondition (success):** Order is Accepted with stock still reserved, or Rejected or Cancelled with the reservation released and a refund if needed.

**Security and audit:** Only shop owner or staff can accept. Every status change stores actor, time and reason (FR-156). Invalid transitions are rejected by the API (FR-155).

---

### UC-08: Dispatch rider and deliver with delivery code

| Field        | Detail                                              |
| ------------ | --------------------------------------------------- |
| Actor        | Rider, Operations (dispatch desk), Customer (buyer) |
| Phase        | P1                                                  |
| Precondition | Order is Accepted. Rider is Active and Online.      |
| Trigger      | Rider accepts a job offer, or Ops assigns a rider.  |
| Linked FR    | FR-160 to FR-182                                    |

**Main flow**

1. Rider gets an offer (pickup area, drop area, distance, fee, COD amount). Accept or decline within 2 minutes (FR-162).
2. First rider to accept wins. Offer is withdrawn from others (FR-163, SC-29).
3. Rider taps "Arrived at shop" (FR-165). Merchant hands over (FR-153). Rider taps "Picked up" (FR-166).
4. Rider taps "Arrived at buyer". The buyer shows the 4-digit delivery code. Rider enters it. Rider taps "Delivered" (FR-167).
5. For COD, rider records cash collected. It must match the order total or a reason is needed (FR-169).
6. Order moves to **Delivered**. For COD, the stock leaves the shop's count when the rider records the cash (step 5, D-37); for Telebirr it left when the payment was confirmed. It becomes **Completed** when the return window ends with no open return (FR-155).

**Alternate and error flows**

- Wrong delivery code: 5 wrong tries lock the step. Call-center override needed (FR-167, SC-31).
- Buyer unreachable: rider can raise the issue after 10 minutes and 3 logged call attempts. Ops decide (FR-168, SC-32).
- Rider cancels or goes offline mid-job: Ops alerted, reassignment, both parties notified (FR-176).
- Order without rider after 5 minutes: highlighted and escalated (FR-175).
- Connection lost: updates queue and sync in order later. Ops see "last seen" (FR-182, SC-30).
- Shop not ready, part damaged, accident or wrong address: rider reports an issue with a photo (FR-180, SC-37).
- Skipped or reversed status step: rejected (FR-165).
- Delivery code is sent only to the buyer, never to the merchant or the rider (FR-204). The buyer can see it in the order screen and ask for a new one; the old one stops working (FR-288).
- Buyer unreachable and Ops decide "return to merchant": order moves to **Delivery failed**, the rider brings the part back, the merchant confirms, and the stock is back: the reservation is released (COD) or the items are put back into stock and the buyer refunded (Telebirr).

**Postcondition (success):** Order is Delivered with delivery time stored (FR-179) and cash reconciled (FR-169).

**Security and audit:** Rider location is shared only while Online or on a job, with Ops only (FR-173, NFR-36). The delivery code is stored as a hash (to check it) and as an encrypted copy that only the buyer's own order screen can read. It is never shown to the rider or merchant (FR-167, FR-288). Assignments and overrides are audit-logged with reason (FR-174).

---

### UC-09: Pay, settle cash and pay out merchant

| Field        | Detail                                                                               |
| ------------ | ------------------------------------------------------------------------------------ |
| Actor        | Customer (pays), Rider (cash), Finance (settles), System (ledger and payouts)        |
| Phase        | P1                                                                                   |
| Precondition | Order is Completed (for payouts). Payment is Paid or COD is recorded.                |
| Trigger      | Order completes, rider deposits cash, or weekly payout batch runs.                   |
| Linked FR    | FR-134, FR-135, FR-140 to FR-144, FR-169 to FR-172, FR-225 to FR-228, FR-259, FR-291 |

**Main flow**

1. Each order gets a receipt: order number, merchant, items, fees, payment method, date and time, and TIN and tax lines where law requires (FR-140, FR-259).
2. Commission is computed per order (default 7 percent; 0 during trial) and written to the merchant payout ledger (FR-142). Every money change writes a ledger entry (NFR-14).
3. Payout is released only after the order is Completed, net of commission and return adjustments (FR-143).
4. Finance creates a weekly payout batch, approves it (four-eyes above the limit, FR-228), exports it, and marks it paid (FR-226).
   4a. A merchant whose net amount is below the minimum payout is skipped; the amount carries to the next batch and the merchant is notified (FR-291, D-26).
5. Rider cash: rider records collected cash. Finance records the daily deposit. Expected and deposited values are compared (FR-172, FR-225).

**Alternate and error flows**

- Refund or payout fails: retry 3 times, then finance exception queue (FR-144, SC-39). Each retry first asks the provider for the status, so money is never sent twice.
- Telebirr fee: paid by Meda Garage, never taken from the merchant's amount. Telebirr money arrives at transaction time; Finance reconciles daily against the Telebirr statement (D-6).
- Rider holds too much cash: new COD jobs blocked until a deposit is recorded (FR-171, SC-34).
- Cash collected differs from the total: reason needed and Finance alerted (FR-169, SC-33).
- Merchant changes payout details: OTP needed, and a 24-hour payout hold with SMS notice (FR-080).
- Merchant deleted or suspended with unpaid balance: payout held until the dispute window ends (SC-43, FR-047).

**Postcondition (success):** Every money movement is in the ledger, and the ledger matches payments and payouts each day (NFR-14).

**Security and audit:** Payout batches, manual refunds and any change to commission are audit-logged. Manual actions above the set limit need a second approver (FR-228). Finance cannot change prices or orders.

---

### UC-10: Return and dispute

| Field        | Detail                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Actor        | Customer (buyer), Merchant, Rider (collection), Admin                                                                                      |
| Phase        | P1                                                                                                                                         |
| Precondition | Order is Delivered, inside the return window (default 24 hours after delivery). A Completed order is by definition past the window (D-38). |
| Trigger      | Buyer taps "Return" on the order.                                                                                                          |
| Linked FR    | FR-183 to FR-191                                                                                                                           |

**Main flow**

1. Buyer picks a reason from a list and attaches 1 to 5 photos (FR-183).
2. Merchant responds within 12 hours with comment and photos (FR-185).
3. Admin decides: Refund, Exchange or Reject. A written reason is required and sent to both sides (FR-186).
4. If approved, a rider collects the part. Merchant confirms receipt and condition (FR-187).
5. Refund amount follows the policy. Merchant ledger and payout adjust automatically (FR-188).
6. Refund goes to the original payment method. COD refunds go to a Telebirr number the buyer gives (FR-189).

**Alternate and error flows**

- Non-returnable category: labelled before purchase (FR-184).
- Request after the window: blocked with the policy shown. Call center can escalate (SC-38).
- Either side disagrees: one dispute allowed. Admin's second decision is final (FR-190).
- Return and dispute rates are shown on the Admin dashboard (FR-191).

**Postcondition (success):** A decision is final, the money moved correctly, and the returned part goes back to stock once the merchant confirms receipt (FR-094).

**Security and audit:** Every step is logged (FR-190). Evidence photos are private (FR-247 pattern).

---

### UC-11: Rate, review and report

| Field        | Detail                                                                 |
| ------------ | ---------------------------------------------------------------------- |
| Actor        | Customer, Merchant, Rider                                              |
| Phase        | P1                                                                     |
| Precondition | The order is Delivered or Completed (verified purchase, FR-193; D-38). |
| Trigger      | "Rate your order" after delivery.                                      |
| Linked FR    | FR-192 to FR-198                                                       |

**Main flow**

1. Buyer rates the merchant and the rider from 1 to 5 stars, with an optional comment up to 500 characters (FR-192).
2. The review can be edited for 24 hours (FR-192).
3. The merchant can post one public reply (FR-195).

**Alternate and error flows**

- Reviews with phone numbers, links or listed bad words are held for moderation (FR-196).
- Shops with fewer than 5 reviews show "New" instead of a score (FR-194).
- Three independent wrong-part reports on a listing auto-hide it pending review (FR-198).
- Users can report a merchant, user, listing or review with a reason. The reporter sees the outcome (FR-197).

**Postcondition (success):** Review is saved, average rating updates, and moderation status is set.

**Security and audit:** Reviews can only come from a completed order. Review swapping is banned in the Merchant Agreement (section 4.2). Admin hide actions are audited.

---

### UC-12: Notifications and preferences

| Field        | Detail                                                           |
| ------------ | ---------------------------------------------------------------- |
| Actor        | All users                                                        |
| Phase        | P1                                                               |
| Precondition | User has a verified phone. Push token is registered for the app. |
| Trigger      | Any event listed in FR-200.                                      |
| Linked FR    | FR-050, FR-055 to FR-059, FR-200 to FR-208                       |

**Main flow**

1. The system creates a notification event (order, delivery, return, payout, security).
2. The system sends push first. If a critical push is not delivered or opened within 60 seconds, it sends SMS (FR-203).
3. The notification centre shows the item, with unread badge and mark read or delete (FR-201).
4. Tapping opens the right screen. If the item is gone, a friendly "no longer available" screen is shown (FR-202).

**Alternate and error flows**

- Push and SMS both fail: retry, then Admin report. Order continues (SC-45, FR-206).
- Security alerts and critical order SMS cannot be turned off (FR-055).
- Marketing is off by default and needs opt-in. Every marketing message has an opt-out (FR-056, FR-254). Withdrawal works within 24 hours (section 4.3).
- Quiet hours (default 22:00 to 07:00) apply to non-critical messages only, if the user turns them on (FR-205).
- Delivery code goes only to the buyer (FR-204).

**Postcondition (success):** The user got the message in their language, and the delivery result is stored.

**Security and audit:** Message content has no full phone number, token or code except the buyer's own delivery code (NFR-30). Notification delivery results are kept (FR-206).

---

### UC-13: Admin operations and configuration

| Field        | Detail                                |
| ------------ | ------------------------------------- |
| Actor        | Admin, Super admin                    |
| Phase        | P1                                    |
| Precondition | Staff account with TOTP MFA (FR-033). |
| Trigger      | Staff logs in to the admin dashboard. |
| Linked FR    | See section 3.1                       |

**Main flow**

1. Staff sees the dashboard: orders today, GMV, active merchants, acceptance rate, delivery time, disputes, rating (FR-209).
2. Staff works queues: merchant approvals, rider approvals, moderation, disputes and refunds with SLA timers (FR-213, FR-232).
3. Staff changes config (commission, zones, fees, timeouts, feature flags). Each change is versioned with an effective date and never changes orders already placed (FR-214, FR-215).
4. Every sensitive action is written to the immutable audit log (FR-217, FR-218).

**Alternate and error flows**

- No impersonation of users (FR-229).
- Unlock an account: reason required, audited (FR-026).
- Suspend or ban a user: staged workflow with reason. Appeal through support (FR-199).
- Maintenance mode with a custom message (FR-230).
- Staff cannot approve their own four-eyes request (FR-228).
- Feature flags switch P2 features per city and role without an app release (FR-231).

**Postcondition (success):** The change is applied with the right effective date and an audit record exists.

**Security and audit:** Admin tools are reachable only with MFA, and ideally from an IP allow-list or VPN (NFR-32). Staff access to production data is least-privilege and logged (NFR-30).

---

### UC-14: Call-center assisted order

| Field        | Detail                                                                |
| ------------ | --------------------------------------------------------------------- |
| Actor        | Call-center agent                                                     |
| Phase        | P1                                                                    |
| Precondition | Agent is signed in with MFA. Caller has agreed to the Terms by phone. |
| Trigger      | A customer or merchant calls, or messages on Telegram or WhatsApp.    |
| Linked FR    | FR-219 to FR-224                                                      |

**Main flow**

1. Agent finds the caller by phone, name or order number (FR-219).
2. If no account exists, agent makes a light profile after recording verbal consent. It turns into a full account when the same number registers (FR-221).
3. Agent creates the order: searches stock, picks items, address and payment (FR-220). The order is flagged "assisted".
4. Buyer gets a confirmation SMS (FR-220). The call is logged with time, agent, outcome and notes (FR-222).

**Alternate and error flows**

- Number already registered: order attaches to the existing account. No duplicate (SC-44).
- Agent sees masked phone numbers unless on an active call. No payment data, no passwords (FR-223).
- Quick-reply scripts for common cases (FR-224).

**Postcondition (success):** Order exists, buyer is confirmed, call is logged.

**Security and audit:** Consent evidence (agent id, time) is stored (section 4.3). Calls are logged. If calls are recorded, a spoken notice is given first (section 4.1).

---

### UC-15: Finance reconciliation and payouts

| Field        | Detail                                          |
| ------------ | ----------------------------------------------- |
| Actor        | Finance                                         |
| Phase        | P1                                              |
| Precondition | Finance account with MFA. Daily data is closed. |
| Trigger      | Daily close, or weekly payout batch.            |
| Linked FR    | FR-103, FR-169, FR-172, FR-225 to FR-228        |

**Main flow**

1. Finance sees daily cash reconciliation per rider with discrepancies flagged (FR-225, FR-172).
2. Finance builds the weekly payout batch, checks it, approves it, exports it for bank or Telebirr, and marks it paid (FR-226).
3. Finance generates the monthly commission report per merchant and the platform total (FR-227).

**Alternate and error flows**

- Failed payout: retry, then escalate (FR-144).
- Batch above the set amount: second approver needed (FR-228).

**Postcondition (success):** Every cent is explained by a ledger entry, and the daily ledger check passes (NFR-14).

**Security and audit:** Finance exports are audit-logged (FR-218). Finance cannot edit orders or prices.

---

### UC-16: Privacy, data export and account deletion

| Field        | Detail                                               |
| ------------ | ---------------------------------------------------- |
| Actor        | Any user                                             |
| Phase        | P1                                                   |
| Precondition | Signed in.                                           |
| Trigger      | "Export my data" or "Delete my account" in Settings. |
| Linked FR    | FR-044 to FR-048, FR-234, FR-260, FR-262             |

**Main flow (export)**

1. User taps Export. A request is created with date and due date (FR-262).
2. Within 7 days the file (JSON and CSV, zipped) is ready. A link valid 48 hours is sent (FR-048).

**Main flow (delete)**

1. User taps Delete. Server checks blockers: unsettled payouts, cash owed, open disputes, active deliveries (FR-047). If none, the request starts a 14-day grace period (FR-045).
2. Signing in during the grace period cancels the request.
3. After the grace period, personal data is erased or anonymised within 30 days. Orders, payments and audit logs are kept but de-identified where law allows (FR-046, NFR-38).

**Alternate and error flows**

- Open orders: deactivation or deletion blocked until they are complete or cancelled (FR-044).
- Legal hold flag blocks purge (FR-260).
- Retention job writes results to the audit log (FR-234).

**Postcondition (success):** User data is gone or de-identified on time, and the record of the request remains.

**Security and audit:** Export links expire in 48 hours and can be used only by the owner. Deletion steps are logged (NFR-39).

---

### UC-17: Field agent onboards merchant

| Field        | Detail                                              |
| ------------ | --------------------------------------------------- |
| Actor        | Field agent (staff), Merchant                       |
| Phase        | P1                                                  |
| Precondition | Field agent account is active and has MFA (FR-290). |
| Trigger      | Field agent visits a shop and starts a profile.     |
| Linked FR    | FR-074 (also FR-060 to FR-073)                      |

**Main flow**

1. Agent creates the merchant profile on the merchant's behalf.
2. OTP goes to the merchant's phone. Merchant must confirm (consent).
3. Agent photographs stock and uploads it (FR-074).
4. Merchant finishes the wizard and accepts the agreement on their own phone (FR-253).

**Alternate and error flows**

- Merchant does not confirm OTP: profile stays as Draft and is not visible.
- Agent cannot approve the merchant. Admin does (FR-072).

**Postcondition (success):** A draft merchant profile with photos is waiting for the merchant to finish and for Admin approval.

**Security and audit:** Agent actions are logged with agent id (FR-218). Agent cannot see payout details (FR-077 pattern).

---

## 3.3 Phase 2 use cases (stubs, hidden behind feature flags)

These are kept so nothing is lost. They are not built in P1 (SRS section 7). Full detail comes after the go decision.

| ID    | Use case                                  | Summary                                                                                                           | Linked FR                |
| ----- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------ |
| UC-18 | Book garage, mechanic or car-wash service | Choose vehicle, service, date, time, address; provider accepts or rejects; double-booking blocked.                | FR-263 to FR-270, FR-274 |
| UC-19 | Escrow payment and warranty claim         | Funds held by a licensed partner until buyer confirms. Warranty claim with mediation. Needs legal approval first. | FR-271, FR-272           |
| UC-20 | Fleet portal and bulk orders              | Company accounts, many users, approvals, bulk pricing, invoices.                                                  | FR-278                   |

---

## 3.4 Checklist check (production documentation checklist 2026)

Use this list in PR review for every change that touches a use case.

- [ ] Each use case lists the actor, precondition, trigger, main flow, errors and postcondition (checklist 3.7).
- [ ] Each error flow has a matching test in doc 9.
- [ ] Each screen state (loading, empty, error, offline, access denied) is in doc 6 (checklist 4.1).
- [ ] Duplicate actions are covered: double tap, refresh, network drop, retry (checklist 3.7, 5.5).
- [ ] Session expiry during work is covered (SC-01, checklist 3.7).
- [ ] Permission changes and disabled accounts are covered (FR-035, FR-036, SC-03, SC-04).
- [ ] Deleted or unavailable items are covered (SC-15, checklist 3.5).
- [ ] Audit history exists for sensitive actions (FR-218).
- [ ] Notifications and failed deliveries are covered (FR-200 to FR-206).
- [ ] Each UC is linked forward to at least one endpoint in doc 5.

---

## 3.5 Open questions for this doc

| #   | Question                                                                                     | Affects        |
| --- | -------------------------------------------------------------------------------------------- | -------------- |
| 1   | Can a guest browse and search without signing in? (Assumed: yes, cart needs sign-in.)        | UC-05, UC-06   |
| 2   | Return window for each category (SRS open question 5).                                       | UC-10          |
| 3   | Merchant response window. Decided: 10 minutes by default (SRS FR-149), set by ConfigVersion. | UC-07          |
| 4   | Whether a rider is an employee or contractor. Changes the Rider Agreement and pay model.     | UC-08, UC-09   |
| 5   | Whether calls are recorded (SRS open question 7).                                            | UC-14          |
| 6   | ~~D-36 to D-50 from the cross-check.~~ All decided on 29 Dec 2026 (doc 10, section 10.12).   | UC-06 to UC-11 |
