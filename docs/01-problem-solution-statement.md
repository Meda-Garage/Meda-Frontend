# 1. Problem & Solution Statement

**Project:** Meda Garage
**Owner:** [Name to confirm]
**Status:** Draft

---

## 1.1 Problem Statement

Buying spare car parts in Addis Ababa is slow and risky. Buyers often visit many shops or make many calls to find one part, and they cannot easily check the price, the stock, or whether the part is real. Garages and mechanics find customers and suppliers only through word-of-mouth, and they have no ratings to show quality. Spare part shops can only sell to the buyers who walk in or call them.

---

## 1.2 Target Users

| User type                   | Who they are                                                                           | What they need from this system                                                           |
| --------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Spare part owner (merchant) | Shop owner or staff who sells parts, for example in the Autobus Tera and Mercato areas | List stock with photos and prices, receive and accept orders, see sales and payouts       |
| Garage or mechanic (buyer)  | Repairs cars and buys parts often for repair jobs                                      | Search by car model and part, compare prices, reorder quickly, get delivery to the garage |
| Vehicle owner (buyer)       | Private car owner                                                                      | Find the right part, see the price and delivery fee, return a wrong part                  |
| Rider                       | Delivers parts to buyers                                                               | See jobs and fees, navigate, confirm pickup and delivery                                  |
| Call-center agent           | Staff who take orders by phone                                                         | Create orders for buyers or merchants, track orders, solve complaints                     |
| Admin / operations          | Meda Garage team that runs the platform                                                | Approve merchants, assign riders, handle disputes, see reports                            |

---

## 1.3 Proposed Solution

Meda Garage is **one responsive web app** that works in phone and desktop browsers. After sign-in, each person sees the screens for their role: buyer, merchant, rider, call-center agent, field agent, finance or admin. There are no separate mobile apps. Merchants and riders can add the web app to their phone's home screen (an installable web app, also called a PWA). Spare part merchants list their stock in one place. Buyers can search by car make, model, year, or part number, compare prices and stock from many merchants, and order with delivery to their garage or home. In the first phase, buyers can pay cash on delivery or with Telebirr, riders deliver the parts, and buyers and merchants rate each other. A call center can also enter orders for people who prefer the phone, so the service does not need a smartphone to be used.

---

## 1.4 Why This Approach (vs. Alternatives Considered)

- **Merchant first:** Spare part owners said they want a tool to reach more buyers. Customers already trust their garage, so the platform reaches buyers through garages and mechanics instead of against them.
- **Phone and Telegram fallback:** Merchants and buyers do not have to leave the phone at once. This makes adoption gradual.
- **Light web app, no app store:** Internet use is still low in Ethiopia, so the web app must load fast on cheap phones and slow networks. A web app needs no install from a store, one codebase serves every role, and updates reach everyone at once. Screens adapt to phone and desktop sizes.
- **Existing apps:** Two apps already exist ("ethio spare market" and "Ethio Spare Parts"). From the proposal, they show a catalog only. The team still needs to test them and record their features before the final decision.
- **Phase 1 only:** This project builds Phase 1. Escrow, warranty, service booking and other later ideas are not part of it.

---

## 1.5 Scope

**In scope (Phase 1, 6-month MVP and pilot in Addis Ababa):**

- One responsive web app with role-based screens (phone and desktop)
- Merchant screens (stock upload, orders, sales)
- Buyer screens with search by vehicle and part, cart, and tracking
- Cash on delivery and Telebirr payment
- Manual dispatch by operations, and rider screens that keep working offline for a short time
- Ratings, reviews, and returns with photos
- Web push notifications and SMS for key events
- Admin screens, including call-center order entry
- English and Amharic language support

**Explicitly out of scope (for now):**

- Native mobile apps (Android or iOS). The web app is used on phones instead.
- Anything after Phase 1: escrow, warranty, service booking (garage, mechanic, car wash), fleet portal, automated dispatch, inventory sync, other cities. These are not specified in these docs.

---

## 1.6 Success Criteria

- 20 or more merchants have at least one order by the end of Month 6.
- 300 or more orders are completed by the end of Month 6.
- At least 30% of buyers place a second order (repeat buyer rate).
- Average delivery time in Addis Ababa is under 3 hours.
- Dispute or return rate is under 5%.
- Average rating for merchants and riders is 4.0 out of 5 or higher.
- At least 70% of active merchants say they are willing to pay commission.
- A buyer can search, order, pay (cash or Telebirr), and confirm delivery in the web app from start to finish, on a phone or a computer.
- A merchant can upload at least 100 items by spreadsheet and update stock in the web app on a low-cost Android phone.

---

## 1.7 Assumptions & Open Questions

| #   | Assumption / Question                                                                                                                                              | Owner                | Resolved? |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------- | --------- |
| 1   | Merchants will keep their stock updated, or stale items will be hidden automatically                                                                               | Operations           | ☐         |
| 2   | Customers will accept ordering through their garage or by phone, not only the web app                                                                                 | Sales / Operations   | ☐         |
| 3   | Telebirr (or another provider) will give API access, fees, and settlement terms that fit the plan                                                                  | Tech lead            | ☐         |
| 5   | Where vehicle-part fit data will come from, and who will keep it updated                                                                                           | Product owner        | ☐         |
| 6   | Who sets the delivery fee zone table, and what the fees are                                                                                                        | Operations / Finance | ☐         |
| 7   | The 2026 figure (about 800,000 vehicles) and the 2020 figure (about 630,000) come from different sources; confirm with a primary source                            | Research             | ☐         |
| 8   | The 900,000 ETB development budget is a placeholder until developer quotes are received                                                                            | Finance              | ☐         |
| 9   | The Year 1 order target (10,400 orders) is much higher than the Phase 1 target (300 orders by Month 6); the financial model needs to be checked against pilot data | Founders             | ☐         |
| 10  | Required licenses for e-commerce, payments, and delivery in Ethiopia                                                                                               | Legal advisor        | ☐         |
