# AGENTS.md

Rules for any AI tool that works in this repository: Claude, Cursor, Copilot, Codex, Gemini or
anything else. Humans follow them too.

Read this file before you change anything. It is short on purpose. The details live in
[`docs/`](docs/README.md), and this file tells you where.

---

## 1. What this repository is

The **web app** for Meda Garage, a spare-parts marketplace in Ethiopia. It is the **only** client
(D-51): one responsive app (phone and desktop) with role-based screens for buyers, merchants,
riders and staff (admin, super admin, finance, ops or dispatcher, call center, field agent). There
are no mobile apps. Phase 1 only (D-52). Routes for every role: doc 6, section 6.15.

It is a single-page app (SPA). It talks to the backend
([Garage-Backend](https://github.com/Meda-Garage/Garage-Backend)) **only over HTTP**.

| Not here                                 | Where it lives                                 |
| ---------------------------------------- | ---------------------------------------------- |
| The API, database, business rules        | Garage-Backend repository                      |
| Public share pages that need server HTML | Not decided for this repo. Ask (doc 6, 6.14.1) |

| Part         | Choice                                                |
| ------------ | ----------------------------------------------------- |
| Runtime      | Node.js **22** LTS (`.nvmrc`)                         |
| Framework    | **React 19** + **Vite** (D-15), single-page app       |
| Language     | TypeScript 6, strict                                  |
| UI           | Tailwind CSS **4** + shadcn/ui (Radix UI)             |
| Routing      | React Router 7                                        |
| Server state | **TanStack Query 5**                                  |
| Client state | Zustand 5, **UI state only**                          |
| HTTP         | Axios, **one** client in `src/lib/axios.ts`           |
| Forms        | React Hook Form + **Zod 4**                           |
| Tests        | Vitest 5 + Testing Library; Playwright for E2E (D-31) |

### Where the truth lives

1. **`docs/`**: the product and technical spec, shared with the backend. For this repo the main
   ones are **doc 6** (screens, states, design rules), **doc 5** (the API contract), **doc 3**
   (use cases) and **doc 9** (test plan). Doc 7 describes backend files only (D-40). The web app's
   folders, files, functions and tests are in doc 6, sections 6.16 to 6.19, and section 5 of this
   file.
2. **This file**: how to work in the repo.
3. **The code**: what exists today.

If the code and the docs disagree, **do not pick one quietly**. Fix the code to match the docs, or
change the docs in the same PR. If the change is in a shared doc (doc 5, for example), the backend
must agree: say so in the PR. If you cannot tell which one is right, stop and ask.

---

## 2. Commands

```bash
nvm use                    # Node 22
npm install                # also turns on the Git hooks
cp .env.example .env       # VITE_API_URL points at the local backend
npm run dev                # http://localhost:5173 (needs the backend on :3000)
```

| Before you hand back work, run | What it does                                 |
| ------------------------------ | -------------------------------------------- |
| `npm run check`                | lint + format check + typecheck + unit tests |
| `npm run build`                | production build to `dist/`                  |
| `npm run test:e2e`             | Playwright, if you changed a user flow       |

Other scripts: `npm test`, `npm run test:watch`, `npm run test:coverage`, `npm run lint:fix`,
`npm run format`, `npm run typecheck`, `npm run preview`.

---

## 3. Scope rules (read before touching anything)

- **One task per change.** Unrelated work goes in a separate commit and PR. A new page and a
  dependency update are two PRs.
- **Stay inside what you were asked to do.** Do not refactor, rename or "clean up" nearby code. If
  you see something wrong, **say so** in your answer. Do not fix it silently in the same diff.
- **Do not invent scope.** Build the screens, fields and states that doc 6 and doc 5 define. If a
  screen needs a field the API does not return, do not fake it. Ask.
- **Do not change a decision.** Decisions have `D-##` numbers (full list: doc 10, section 10.9).
  All are decided except **D-26** and **D-27** (backend topics). Do not resolve them yourself.
- **Phase 1 only (D-52).** Do not build car wash, garage booking, escrow, warranty, fleet or other
  later-phase features.
- **Every screen works on phone and desktop** (360 px to 1440 px and wider, doc 6, 6.2.6). Check
  both before you open a PR.
- **No new dependency** (npm package, CDN, font service, analytics, error tracker, external
  script) without asking first. A new external origin also needs a CSP change (section 8).

---

## 4. Before you write code

1. Find the IDs for the task: screen key and route (doc 6, 6.4), `UC-##` (doc 3), `FR-###` and
   `NFR-##` (doc 2), the endpoints (doc 5), and the test IDs (doc 9).
2. Read the screen's details (doc 6, 6.5) and the states it must show (doc 6, 6.3).
3. Read the endpoint in doc 5: request, response, error codes, idempotency.
4. Check the design in Figma if the task points to it. Doc 6, section 6.9, lists known design
   problems: follow the doc, not the broken design, and say so.
5. **Write the test first.** Use doc 9 test IDs in test names where they exist.

---

## 5. Architecture and folder rules

```text
src/
  pages/              one folder per area, one file per route. Composes hooks and components.
  components/ui/      shadcn/ui components. Add with `npx shadcn add <name>`. Keep edits small.
  components/common/  shared app components (ErrorBoundary, PageLoader, ...)
  components/layouts/ page layouts (AuthLayout, DashboardLayout)
  hooks/              TanStack Query hooks, one file per API resource (useOrders, useSession)
  lib/                axios client, ApiClientError, query client, cookies, cn()
  config/env.ts       the only place that reads import.meta.env
  constants/          routes, query keys, header and cookie names
  routes/             the router and route guards
  store/              Zustand stores for UI state only (create it when first needed)
  types/              API envelope and shared types
  utils/              pure helpers: no React, no HTTP, no clock
  styles/globals.css  Tailwind 4 setup and design tokens (CSS variables)
tests/                unit tests, same folders as src/
e2e/                  Playwright tests and fixtures
```

| Layer                 | May use                                | Must not                                                |
| --------------------- | -------------------------------------- | ------------------------------------------------------- |
| pages                 | hooks, components, utils, constants    | call `api` or axios directly, hold server data in state |
| components/common, ui | other components, utils                | call `api`, read the session unless passed in           |
| hooks                 | `api` from `lib/axios`, TanStack Query | render UI, keep tokens, use `fetch`                     |
| lib/axios             | env, constants, cookies                | import React or the router                              |
| store (Zustand)       | nothing outside itself                 | hold server data, users, tokens or anything secret      |
| utils                 | nothing (pure functions)               | do I/O, read the time, touch the DOM                    |

- **Server data lives in TanStack Query.** Do not copy it into Zustand or `useState`.
- **Query keys** come from `QUERY_KEYS` in `src/constants`. Never type a key by hand twice.
- Files: components and pages in `PascalCase.tsx`, hooks as `useThing.ts`, everything else in
  the existing style of its folder. Imports use the `@/` alias.

If a change does not fit this shape, say so. Do not force it in somewhere.

---

## 6. Things that will break if you do not know them

- **All HTTP goes through `api` from `src/lib/axios.ts`.** Never use `fetch` or a new axios
  instance. You would lose cookies, the CSRF header, the shared refresh and error mapping.
- **The success envelope is already unwrapped.** `const { data } = await api.get<Order>(...)`
  gives the payload, not `{ statusCode, success, data }`.
- **Every failed call throws `ApiClientError`** (`src/lib/api-error.ts`) with `status`,
  `errorCode`, `details`, `requestId` and `retryAfterSeconds`. With no response, `errorCode` is
  `NETWORK_ERROR` or `TIMEOUT` and `status` is `0`.
- **Show text for the `errorCode`, never the server `message`** (doc 6, 6.6; NFR-54).
- **Do not fetch in `useEffect`.** Use a TanStack Query hook. React 19 StrictMode runs effects
  twice in development.
- **Mutations never retry by themselves** (`retry: false`). A retry of a write must reuse the same
  `Idempotency-Key`, so the screen decides (see section 7).
- **Env vars only through `src/config/env.ts`.** A new variable goes into the Zod schema and
  `.env.example`. **Every `VITE_` value is public**: anyone can read it in the bundle.
- **Tailwind 4 has no `tailwind.config.js`.** Theme and tokens are CSS variables in
  `src/styles/globals.css`.
- **Content-Security-Policy** (`nginx/security-headers.conf`): no inline scripts, no `eval`, no
  scripts, fonts or styles from other sites. Fonts come from `@fontsource` packages. A new API or
  image origin means a CSP change and a question first.
- **Zod 4 API.** Use `z.email()`, `z.url()`, `z.uuid()`, `z.prettifyError()`. The old
  `z.string().email()` and `error.flatten()` style is deprecated.
- **No `console.log`.** Lint allows only `console.warn` and `console.error`, and only where there
  is no better option (ErrorBoundary).

---

## 7. API rules (doc 5)

- The API base is `VITE_API_URL` (ends with `/api/v1`). Paths in hooks start with `/`.
- Use only endpoints, fields and error codes from doc 5 (and `openapi/openapi.yaml` in the
  backend repo, when it exists). Do not guess a field name. If one is missing, ask.
- **Money is an integer in santim** (fields end in `Santim`). Never do float math for money. Show
  it with one shared formatter: `2,352.96 ETB` (doc 6, 6.2.3). **The server total is the truth**;
  the screen never sends a computed total as the price.
- Times from the API are ISO 8601 UTC. Show them in **Africa/Addis_Ababa** (FR-051, doc 6, 6.2.3).
- Phone numbers: the API sends masked numbers in lists. Never unmask or log a phone number.
- IDs are UUIDs. Lists use cursor pagination (`limit` max 50, `nextCursor`).
- **Idempotency (doc 5, 5.1.3):** for every write that creates money, orders, deliveries, returns
  or uploads, make one `Idempotency-Key` (`crypto.randomUUID()`) **per user action, before the
  first send**. Reuse it on every retry of the same action. Make a new one only when the user
  changes the action. Disable the submit button while a write is in flight.
- `409 CHANGED_BY_OTHER`: show the latest version and keep the user's unsaved input (doc 6, 6.6).
- `429` and `503`: respect `Retry-After` (`error.retryAfterSeconds`).

---

## 8. Auth and security (doc 5, section 5.1.1, D-1)

**The web app never touches a token.** The backend keeps the session in cookies.

| Cookie          | Readable by JS | What the app does                                       |
| --------------- | -------------- | ------------------------------------------------------- |
| `access_token`  | No (httpOnly)  | Nothing. The browser sends it (`withCredentials`).      |
| `refresh_token` | No (httpOnly)  | Nothing. Only sent to `/api/v1/auth`.                   |
| `csrf`          | Yes            | Copied into `X-CSRF-Token` on POST, PUT, PATCH, DELETE. |

- **Never store a token, session or user data in `localStorage`, `sessionStorage`, IndexedDB,
  Zustand or a URL.** The one exception is the rider offline queue (doc 6, W-21): IndexedDB holds
  only queued rider actions, never tokens or profile data, and is cleared on sign-out. Never add
  an `Authorization` header in this app. Lint
  blocks `localStorage` and `sessionStorage`. Do not work around it.
- Who is signed in comes **only** from `useSession()` (`GET /users/me`).
- On `401` the client refreshes **once** for all parallel requests, then retries once. Do not add
  a second refresh path: two refresh calls with the same token look like token theft to the
  server and sign the user out (`SESSION_REUSED`).
- On sign-out, clear the session and every cached query (`useLogout`), so the next person on the
  same computer sees nothing.
- **Route guards only hide pages.** The server checks the session, role and ownership on every
  request. Never treat a hidden button as security. Never trust a role read in the browser for
  anything that matters.
- Staff roles need TOTP MFA (FR-033). A `403 MFA_REQUIRED` must lead to the MFA step, not a
  generic error.
- After sign-in, only redirect to same-app paths (`safeRedirectPath`). Never to a URL from the
  query string.
- **No raw HTML.** `dangerouslySetInnerHTML` is blocked by lint. Text from the API is shown as
  text. Never build URLs with `javascript:`.
- Links to other sites use `rel="noopener noreferrer"`.
- Do not weaken the CSP, security headers, `noindex` rules (doc 6, 6.14.3), cookie handling or
  lint rules. Not to make a test pass either.

---

## 9. UI rules (doc 6)

- **Every screen handles every state in doc 6, 6.3:** first open, loading (skeleton within 300 ms),
  empty (with one next step), success, error with retry, offline, not found, access denied,
  session expired (keep the form data, return to the same page). A missing state is a bug.
- **Accessibility target: WCAG 2.2 AA (D-48).** Use the checklist in doc 6, 6.10, before merge:
  - every input has a `<label>`; errors are linked with `aria-describedby` and focus moves to the
    first error;
  - everything works with the keyboard, focus is visible and never hidden by sticky bars;
  - icon-only buttons have an accessible name; status is never shown by colour alone;
  - contrast 4.5:1 for text; targets at least 24 px (we use 48 dp on touch);
  - sign-in allows paste and password managers (correct `autocomplete`).
- **Text:** English and Amharic (NFR-54). Until the string table exists, keep user text in one
  place per screen and mark it with `TODO(i18n)`. Layouts must fit text 30 percent longer.
- **Design tokens:** colours, spacing and fonts come from CSS variables in `globals.css` (doc 6,
  6.2.1, to verify against Figma). No hard-coded hex colours in components.
- **Formats** (doc 6, 6.2.3): money in ETB from santim, dates in Addis time, masked phones,
  order numbers in monospace with a copy button.
- **Performance** (doc 6, 6.11): lazy-load each page (`routes/index.tsx`), keep requests under the
  15 s timeout, and do not add heavy libraries without asking.

---

## 10. Tests (doc 9)

- Unit and component tests: Vitest + Testing Library in `tests/`, same folders as `src/`
  (`src/hooks/useOrders.ts` → `tests/hooks/useOrders.test.ts`).
- Find elements by **role and label** (`getByRole`, `getByLabelText`), as a user would. This also
  checks accessibility.
- **No real network.** Mock HTTP with the fake axios adapter in `tests/helpers/mock-adapter.ts`.
  Render with `renderWithQuery` from `tests/helpers/render.tsx` (fresh cache per test).
- E2E: Playwright in `e2e/`, against the production build. Mock the API with `page.route` and the
  helpers in `e2e/fixtures.ts`. Add an E2E test when you add or change a user flow.
- Test the states, not just the happy path: loading, empty, error, `401`, `403`, `409`, `422`.
- **Every new file or function gets tests in the same change.**
- Do not delete, skip or weaken a test to make it pass. If a test is wrong, say why.

---

## 11. Secrets: hard rule, no exceptions

- This app runs in the browser. **Everything in it is public.** It must never contain a secret:
  no API keys with power, no tokens, no passwords, no service credentials.
- Never put a real secret, token or personal data in code, tests, fixtures, commits, PR text,
  screenshots or a chat with any AI tool. Use obviously fake data (`Abebe Kebede`,
  `+251 9•• ••• 678`).
- Never read `.env` and copy its values anywhere.
- Never log tokens, cookies, passwords, OTP codes or full phone numbers.
- CI runs gitleaks. A leaked secret must be rotated, not just deleted.

---

## 12. Git and pull requests

- `main` is the release branch. `dev` is the integration branch. **Branch from `dev`, open PRs
  into `dev`.** Only `dev` can be merged into `main` (CI checks this). Never push to `main` or
  `dev` directly.
- Branch names: `type/short-description` (`feat/merchant-approvals`, `fix/login-focus`).
- Commits: [Conventional Commits](https://www.conventionalcommits.org) (`feat(orders): add order
list page`). commitlint enforces this.
- Git hooks: pre-commit runs ESLint and Prettier on staged files. pre-push runs `npm run check`.
  **Never use `--no-verify`.**
- Fill in every section of the PR template. The **PR policy** check needs: Issue (`#12 - Title`),
  What this PR does, Commits (real hashes from this PR), Tests (numbers), Lint and build (both
  results). Add screenshots for UI changes.
- CI must be green: lint, format, typecheck, build, unit tests, E2E, audit, secret scan, Docker.
- Do not change CI, hooks, lint rules, the CSP or the PR policy to get around a failure. Fix the
  cause.

---

## 13. Definition of done

- [ ] It does what the task asked, and nothing more.
- [ ] It matches doc 6 (screen, states, formats) and doc 5 (endpoints, fields, error codes), or
      the docs are updated in the same PR.
- [ ] Folder and layer rules are followed. All HTTP goes through `api` and a hook.
- [ ] Every screen state is handled. The accessibility checklist (doc 6, 6.10) passes.
- [ ] Writes use an `Idempotency-Key` where doc 5 asks for one, and cannot be sent twice.
- [ ] Tests are written and pass. `npm run check` and `npm run build` pass, and
      `npm run test:e2e` if a flow changed.
- [ ] No tokens or personal data in browser storage, code, logs or fixtures. No `console.log`.
- [ ] Your answer lists what you changed, what you checked, and anything you noticed but did not
      change.

---

## 14. Stop and ask a human when

- The docs do not cover the case, two docs disagree, or the design and the docs disagree.
- The task needs an endpoint, field or error code that is not in doc 5.
- The task needs a new dependency, external service, font, script or origin (CSP).
- The task would change a `D-##` decision, a security setting, auth handling, CI, hooks or the PR
  policy.
- You would need to store anything in the browser, or delete or skip tests.
- You are not sure. Say what you are unsure about and propose an approach. Do not guess.

---

## Keeping this file up to date

When a rule here changes (a new decision, a new tool, a new trap), update this file in the same PR.
`CLAUDE.md` only points here, so there is one set of rules for every tool.
