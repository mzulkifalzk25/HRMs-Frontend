# HRMs

**FormbaxHR** is an enterprise HR management system (employees, attendance, leave and approvals, organization, imports, reports, notifications, audit) inspired by Zoho People in functionality, with its own design. This repository is the **frontend**. It talks to a separate Django 5.2 + Django REST Framework + PostgreSQL backend (its own repository) through `VITE_API_BASE_URL`; there is no mock mode.

> Status: **all main features built and connected to the Django API** (authentication, role dashboards, employees and organization, attendance with correction requests, leave and approvals, holidays, notifications and announcements, Excel imports, reports, settings, audit). Feature checklist: [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md). Progress: [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md).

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
pnpm dev          # http://localhost:5173; needs the backend running at VITE_API_BASE_URL
```

Start the backend first (see its README; by default it serves `http://localhost:8000/api/v1`). No `.env` file is needed for development: missing variables fall back to the defaults in `.env.example` (a console warning says so). Sign in with an account created in the backend.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Start the dev server |
| `pnpm build` | Type-check and build for production |
| `pnpm preview` | Serve the production build (needs environment variables, see below) |
| `pnpm typecheck` | TypeScript (strict) for app, tests and config |
| `pnpm lint` | oxlint, including architecture import rules |
| `pnpm format` / `pnpm format:check` | Prettier write / check |
| `pnpm test` | Run all tests once (against the in-memory fake backend, no server needed) |
| `pnpm test:watch` | Tests in watch mode |
| `pnpm test:coverage` | Tests with a coverage report (`coverage/`) |
| `pnpm test:tz` / `pnpm test:timezones` | Tests under `America/Los_Angeles` / under UTC, Los Angeles and Karachi (proves timezone independence; POSIX shells) |
| `pnpm test:e2e` | Playwright end-to-end tests; **need a running backend with test data, not wired up yet** (the specs were written for the removed mock mode). Starts its own dev server on port 5179 and uses the installed Google Chrome (`channel: 'chrome'`, no browser download). Run `pnpm exec playwright install chromium` and remove `channel` in `playwright.config.ts` if Chrome is not installed |

Before finishing a change: `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build` (and `pnpm test:e2e` for flows across screens).

## Environment

| Variable | Example | Meaning |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8000/api/v1` | Django REST API base URL (http or https) |

- Copy `.env.example` to `.env.local` to override values locally. `.env*` files are gitignored (except `.env.example`).
- These values are bundled into the browser app: **never put secrets in them**.
- Invalid values always stop the app with a clear error. **Production builds refuse missing values** (they never silently fall back to a default URL). To preview a production build locally, create `.env.production.local` from `.env.example` first.

## Backend integration

- Every domain has a typed service interface and an HTTP implementation (`*.http.ts`); `src/services/registry.ts` builds them. The contract is [`docs/API_INTEGRATION.md`](docs/API_INTEGRATION.md); the backend lists its deviations in its own `docs/API_CHANGES.md`.
- The HTTP client unwraps the backend's `{message, data}` envelope, camelizes keys and validates every response with Zod.
- New accounts receive a temporary password by email and must choose their own password at first sign-in (`/change-password`). HR can import its employee-record sheet (Employees → Import HR sheet) and create login accounts in one click.
- Live screens (dashboards, today's attendance, approval inboxes, summaries) refresh every 60 seconds while visible, and dashboards refresh after every change (D-106). The API has no push channel.
- Unit tests swap the registry for an in-memory fake backend with fictional data (`src/test/fake-backend/`); lint blocks application code from importing it.
- The HTTP client (`src/services/api/`) normalizes every failure into an `ApiError`, validates responses with Zod, supports timeouts and cancellation, and has refresh-on-401 hooks. Sessions use JWT: access token in memory, refresh token in an httpOnly cookie with rotation, blacklisted on logout.
- Frontend role checks are for user experience only; the backend is authoritative for authentication, permissions and business rules.
- API conventions and endpoints: [`docs/API_INTEGRATION.md`](docs/API_INTEGRATION.md).

## Project structure

```text
src/
  app/          router, providers, layouts (app shell), navigation
  components/   ui/ (shadcn, generated), feedback/, shared/
  features/     one folder per domain (api/, components/, pages/, schemas/, lib/)
  services/     api/ (HTTP client), auth/, health/, registry.ts
  lib/          env, date/time helpers, utilities
  constants/    APP_TIMEZONE, display formats
  test/         test setup, helpers and the fake backend used by unit tests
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
