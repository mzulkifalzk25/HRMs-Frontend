# HRMs

**FormbaxHR** is an enterprise HR management system (employees, attendance, leave and approvals, organization, imports, reports, notifications, audit) inspired by Zoho People in functionality, with its own design. This repository is the **frontend**. A separate Django 5.2 + Django REST Framework + PostgreSQL backend will be built later; until then the app runs on **mock services with fictional data**.

> Status: **all main features built in mock mode** (authentication, role dashboards, employees and organization, attendance with correction requests, leave and approvals, holidays, notifications and announcements, Excel imports, reports, settings, audit). Feature checklist: [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md). Progress: [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md).

## Technology

| Area | Choice |
|---|---|
| UI | React 19, TypeScript 7 (strict), Vite 8 |
| Styling | Tailwind CSS 4 (design tokens in `src/index.css`), shadcn/ui on Radix, Lucide icons |
| Data | TanStack Query 5, TanStack Table 9, native `fetch` client |
| Forms | React Hook Form + Zod 4 |
| Routing | React Router 8 |
| Dates | date-fns 4 + @date-fns/tz (organization timezone `Asia/Karachi`) |
| Charts | Recharts 3 |
| Quality | Vitest 5 + Testing Library + jsdom, Playwright (E2E), oxlint, Prettier |
| Package manager | pnpm 12 (Node.js ≥ 26, see `.nvmrc`) |

## Getting started

```bash
pnpm install
pnpm dev          # http://localhost:5173, mock mode by default
```

No `.env` file is needed for development: missing variables fall back to the defaults in `.env.example` (a console warning says so).

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Start the dev server |
| `pnpm build` | Type-check and build for production |
| `pnpm preview` | Serve the production build (needs environment variables, see below) |
| `pnpm typecheck` | TypeScript (strict) for app, tests and config |
| `pnpm lint` | oxlint, including architecture import rules |
| `pnpm format` / `pnpm format:check` | Prettier write / check |
| `pnpm test` | Run all tests once |
| `pnpm test:watch` | Tests in watch mode |
| `pnpm test:coverage` | Tests with a coverage report (`coverage/`) |
| `pnpm test:tz` / `pnpm test:timezones` | Tests under `America/Los_Angeles` / under UTC, Los Angeles and Karachi (proves timezone independence; POSIX shells) |
| `pnpm test:e2e` | Playwright end-to-end tests in mock mode; starts its own dev server on port 5179 and uses the installed Google Chrome (`channel: 'chrome'`, no browser download). Run `pnpm exec playwright install chromium` and remove `channel` in `playwright.config.ts` if Chrome is not installed |

Before finishing a change: `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build` (and `pnpm test:e2e` for flows across screens).

## Environment

| Variable | Example | Meaning |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8000/api/v1` | Django REST API base URL (http or https) |
| `VITE_USE_MOCK_API` | `true` | `true` = mock services with fictional data, `false` = call the API |

- Copy `.env.example` to `.env.local` to override values locally. `.env*` files are gitignored (except `.env.example`).
- These values are bundled into the browser app: **never put secrets in them**.
- Invalid values always stop the app with a clear error. **Production builds refuse missing values** (they never silently fall back to mock data). To preview a production build locally, create `.env.production.local` from `.env.example` first.

## Mock mode and backend integration

**Switching to the real API:** set `VITE_USE_MOCK_API=false` and `VITE_API_BASE_URL` (for example in `.env.local`) and restart. No screen changes; the contract the backend must meet is in [`docs/API_INTEGRATION.md`](docs/API_INTEGRATION.md) (see its changelog, section T).

- Every domain has a typed service interface with two implementations: HTTP (`*.http.ts`) and mock (`*.mock.ts`). `src/services/registry.ts` picks one set based on `VITE_USE_MOCK_API`; screens never change.
- In mock mode a **"Mock data"** badge is always visible in the top bar. Mock data is fictional.
- **Demo sign-in (mock mode only):** the login page lists one fictional account per role (HR Administrator, Manager, Senior PM, Associate PM, Team Lead, Employee) with the shared demo password; click one to fill the form. The account menu offers **Switch demo user** and **Reset demo data**. Test links for password reset and invitations are shown on those pages in mock mode.
- **Saved between reloads:** mock data and the demo session are kept in the browser's localStorage (only fictional data, never tokens), so changes survive a reload and show on every screen. "Reset demo data" in the account menu returns to the seed data.
- **Mock HR data:** about 28 fictional employees in 6 departments, plus teams and projects, behave like a real server (each role sees only its scope; only HR can change data; duplicate emails and reporting loops are rejected).
- **Mock attendance:** about ten weeks of fictional weekday attendance (some Late-In days, early departures and forgotten check-outs). Demo accounts start today without a check-in, so you can try check-in and check-out; the mock clock is your device clock, while all times are shown and classified in Pakistan time. HR can correct records with a reason; anyone can request a correction (for example a missed check-out) that their manager, or HR, approves. Time after 6:00 PM is shown as overtime (tracking only).
- **Mock leave:** every active person starts the year with 7 Medical/Sick, 7 Casual and 7 Annual days. About ten fictional requests exist: some already approved or declined, others waiting for the demo Manager, Team Lead, Associate PM, Senior PM and HR accounts, so the approval inbox has work in it. A few fixed-date public holidays are seeded; everyone sees them on the Holidays page.
- **Mock notifications:** leave actions notify the right people (HR always), attendance reminders appear after 9:15 AM for anyone who has not checked in, and two fictional HR announcements exist. Notifications are in-app only.
- Lint blocks importing mock modules from screens or components.
- The HTTP client (`src/services/api/`) normalizes every failure into an `ApiError`, validates responses with Zod, supports timeouts and cancellation, and has refresh-on-401 hooks. Sessions use JWT: access token in memory, refresh token in an httpOnly cookie with rotation, blacklisted on logout (wired up in Phase 2).
- Frontend role checks are for user experience only; the backend is authoritative for authentication, permissions and business rules.
- API conventions and endpoints: [`docs/API_INTEGRATION.md`](docs/API_INTEGRATION.md).

## Project structure

```text
src/
  app/          router, providers, layouts (app shell), navigation
  components/   ui/ (shadcn, generated), feedback/, shared/
  features/     one folder per domain (api/, components/, pages/, schemas/, lib/)
  services/     api/ (HTTP client), mock/ (mock infrastructure), registry.ts
  lib/          env, date/time helpers, utilities
  constants/    APP_TIMEZONE, display formats
  test/         test setup and helpers
```

Full rules (dependency directions, naming, deviations): [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Documentation

| File | Contents |
|---|---|
| [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md) | Feature checklist (done / partial / missing) |
| [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md) | Phases, tasks, acceptance criteria, progress and verification logs |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Confirmed decisions, recommendations, open questions |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Folder map, import rules, naming |
| [`docs/API_INTEGRATION.md`](docs/API_INTEGRATION.md) | API conventions and endpoint contracts for the Django backend |
| [`CLAUDE.md`](CLAUDE.md) | Working rules and session checklist for this repository |

## Commit messages

One line: `<type>: <summary>`, where type is `feat`, `fix`, `refactor`, `docs` or `chore` and the summary is 5–15 words in imperative mood. Details in `CLAUDE.md` §8.
