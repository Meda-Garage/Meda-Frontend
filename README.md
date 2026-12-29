# Meda Garage: web frontend

The web dashboards for **Meda Garage**, a spare-parts marketplace in Ethiopia. This app is for
staff and merchants on the web: admin, finance, ops, call center and merchant screens
(docs/06-frontend-ui.md, section 6.4.4).

It is a single-page app (SPA). It talks to the backend API
([Garage-Backend](https://github.com/Meda-Garage/Garage-Backend)) over HTTP only. The mobile apps
live in another repository.

The product spec is in [`docs/`](docs/README.md). Rules for AI tools are in `AGENTS.md`.

## Tech stack

| Part         | Choice                                              |
| ------------ | --------------------------------------------------- |
| Runtime      | Node.js 22 LTS (`.nvmrc`)                           |
| Build        | Vite 8                                              |
| Language     | TypeScript 6 (strict)                               |
| UI           | React 19, Tailwind CSS 4, shadcn/ui (Radix UI)      |
| Routing      | React Router 7                                      |
| Server state | TanStack Query 5                                    |
| Client state | Zustand 5 (UI state only, never auth data)          |
| HTTP         | Axios (one client in `src/lib/axios.ts`)            |
| Forms        | React Hook Form + Zod 4                             |
| Tests        | Vitest 5 + Testing Library, Playwright for E2E      |
| Code quality | ESLint 10, Prettier, Husky, lint-staged, commitlint |
| Serving      | nginx (unprivileged) in Docker                      |

## Getting started

You need Node.js 22. With nvm:

```bash
nvm use
```

```bash
npm install
```

```bash
cp .env.example .env
```

```bash
npm run dev
```

Open http://localhost:5173. You also need the backend running on http://localhost:3000 (see the
backend README).

### Environment variables

| Name            | What it is                                     | Example                        |
| --------------- | ---------------------------------------------- | ------------------------------ |
| `VITE_API_URL`  | Backend base URL, with `/api/v1`               | `http://localhost:3000/api/v1` |
| `VITE_APP_NAME` | Name in the page header                        | `Meda Garage`                  |
| `VITE_APP_ENV`  | `development`, `test`, `staging`, `production` | `development`                  |

- They are checked with Zod when the app starts (`src/config/env.ts`). A bad value stops the app
  with a clear error.
- `VITE_API_URL` must use `https` in production.
- **Every `VITE_` value is built into the JavaScript bundle, so anyone can read it. Never put a
  secret in it.**

## Scripts

| Command                 | What it does                                   |
| ----------------------- | ---------------------------------------------- |
| `npm run dev`           | Start the dev server                           |
| `npm run build`         | Typecheck and build to `dist/`                 |
| `npm run preview`       | Serve the built app on port 4173               |
| `npm run check`         | Lint + format check + typecheck + unit tests   |
| `npm run lint`          | ESLint (warnings fail too)                     |
| `npm run lint:fix`      | ESLint with auto fix                           |
| `npm run format`        | Format all files with Prettier                 |
| `npm run format:check`  | Check formatting only                          |
| `npm run typecheck`     | TypeScript only                                |
| `npm test`              | Unit tests once                                |
| `npm run test:watch`    | Unit tests in watch mode                       |
| `npm run test:coverage` | Unit tests with coverage report in `coverage/` |
| `npm run test:e2e`      | Playwright tests against the production build  |

The first time you run E2E tests, install the browser:

```bash
npx playwright install chromium
```

E2E tests mock the API with `page.route`, so they do not need the backend.

## How sign-in works (web)

The web app uses **cookies**, not tokens in JavaScript (docs/05-api-spec.md, section 5.1.1).

1. The user signs in with phone and password (`POST /auth/login/password`).
2. The API sets three cookies:
   - `access_token` (httpOnly): JavaScript cannot read it.
   - `refresh_token` (httpOnly, only sent to `/api/v1/auth`).
   - `csrf` (readable): the app copies it into the `X-CSRF-Token` header on every
     `POST`, `PUT`, `PATCH` and `DELETE`.
3. The app never stores a token in `localStorage`, `sessionStorage` or a store. ESLint blocks
   `localStorage` and `sessionStorage`.
4. Who is signed in comes from `GET /users/me` (`useSession`). The server is the only source of
   truth.
5. When a request gets `401`, the client calls `POST /auth/refresh` **once** (parallel requests
   share one call), then retries. If refresh fails, the session ends and the user goes to sign in,
   then back to the same page.

**Deploy note:** the `csrf` cookie is set by the API. The app can read it only if the app and the
API share a cookie domain. In production, serve them on the same site (for example
`app.example.et` and `api.example.et`) and set `COOKIE_DOMAIN=.example.et` on the backend. On
localhost this works out of the box, because cookies do not depend on the port.

The route guards (`ProtectedRoute`, `PublicRoute`) only hide pages. **The server checks the
session, role and ownership on every request.**

## Project structure

```text
src/
  components/
    common/      shared app components (ErrorBoundary, PageLoader, UserCard)
    layouts/     page layouts (AuthLayout, DashboardLayout)
    ui/          shadcn/ui components (generated, keep edits small)
  config/        env.ts: the only place that reads import.meta.env
  constants/     routes, query keys, header and cookie names
  hooks/         useSession, useLogin, useLogout
  lib/           axios client, API error type, query client, cookies, cn()
  pages/         one folder per area (auth, dashboard)
  routes/        router and route guards
  styles/        globals.css (Tailwind and design tokens)
  types/         API envelope and shared types
  utils/         pure helpers (phone format, safe redirect, dates)
tests/           unit tests, same folders as src/
e2e/             Playwright tests
nginx/           nginx config and security headers for the Docker image
```

## Docker

The image builds the app and serves it with unprivileged nginx on port 8080.

```bash
docker build --build-arg VITE_API_URL=https://api.example.com/api/v1 -t meda-frontend .
```

```bash
docker run --rm --read-only --tmpfs /tmp --cap-drop ALL -p 8080:8080 meda-frontend
```

- `VITE_API_URL` is a **build** argument. Build one image per environment.
- nginx sends the security headers from docs/06-frontend-ui.md 6.14.4: a strict
  Content-Security-Policy (no inline scripts, `frame-ancestors 'none'`, `connect-src` limited to
  the API), HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy` and `X-Robots-Tag: noindex`.
- `/healthz` returns `ok` for health checks.
- Files in `/assets/` are cached for a year (their names have a hash). `index.html` is never cached.

## Git workflow

- `main` is the release branch. `dev` is the integration branch.
- Branch from `dev` and open pull requests into `dev`. Only `dev` can be merged into `main` (CI
  checks this).
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), for example
  `feat(orders): add order list page`. commitlint checks this.
- Git hooks (Husky):
  - **pre-commit:** ESLint and Prettier on staged files.
  - **commit-msg:** commitlint.
  - **pre-push:** `npm run check` (lint, format, typecheck, unit tests).
- Fill in every section of the PR template. The **PR policy** check reads it.

## CI

Runs on every push and pull request to `main` and `dev`:

| Job                            | What it checks                                   |
| ------------------------------ | ------------------------------------------------ |
| Lint, format, typecheck, build | code quality and a production build              |
| Unit tests                     | Vitest with coverage                             |
| E2E tests                      | Playwright on Chromium against the built app     |
| Security                       | `npm audit` (high and critical) and gitleaks     |
| Docker image                   | builds the image and checks the security headers |
| Only dev into main             | PRs into `main` must come from `dev`             |
| PR policy                      | the PR description has every required section    |

Dependabot opens weekly update PRs for npm, GitHub Actions and Docker.
