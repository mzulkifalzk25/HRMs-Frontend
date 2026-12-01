# FormbaxHR — Implementation Status (frontend)

> Gap analysis against `docs/` (plan, decisions, API spec). Created 2026-11-29 on `feat/frontend-completion`, before coding; updated as items land.
> ✅ done (screen exists, works end-to-end on mock data, loading/empty/error states) · 🟡 partial · ❌ missing.
> **2026-12-01:** mock mode was removed (D-105). The app now runs only against the Django API; rows below that mention mock mode describe the state on 2026-11-29. Integration status: `docs/IMPLEMENTATION_PLAN.md` section A.

## 1. Gap analysis (before this branch)

| Area | Feature | Status | Notes / gap |
|---|---|---|---|
| Auth | Login, logout, forgot/reset password, invitation | ✅ | P2; JWT handling per D-078/D-079 |
| Auth | Six roles, role redirect, guards, 403/404 | ✅ | UX only (D-027) |
| Auth | Demo accounts on login (one click per role) | ✅ | Mock-mode panel |
| Auth | Switch demo user without hunting for logout | 🟡 | Only via sign out; no "switch demo user" in the account menu |
| Auth | Mock session survives a page reload | 🟡 | A reload signs you out in mock mode (D-082) |
| Users / employees | Directory: search, filters, sort, pagination | ✅ | P3 |
| Users / employees | Directory CSV export | ❌ | Attendance, leave and reports export; the directory does not |
| Users / employees | Profile, create (invitation), edit, (de)activate | ✅ | P3 |
| Organization | Departments, designations, teams, projects, reporting lines, org chart | ✅ | P3 |
| Attendance | Check in / check out widget, Karachi clock | ✅ | P4 |
| Attendance | No check-out without check-in, no double check-in | ✅ | Mock returns 409 |
| Attendance | Late-In (after 09:15:00) and early check-out (before 17:45) | ✅ | D-051, D-086 |
| Attendance | Overtime | ❌ | Not in docs; requested now. Tracking only (no payroll, D-053) |
| Attendance | Shifts | ✅ | Docs define one standard shift (09:00–18:00, D-051/D-054), shown read-only in Settings. Multiple shifts are not in the docs |
| Attendance | Missed punches (missing check-out) | ✅ | Flagged from the next day (D-086) |
| Attendance | Correction **requests** by employees + approval | ❌ | Only HR direct corrections exist (Q-ATT-04 provisional) |
| Attendance | History, calendar, team/org records, filters, CSV | ✅ | P4 |
| Leave | Types, balances, ledger, apply, approve/decline, cancel | ✅ | P5 |
| Leave | Balance checks, no overlap, no self-approval, routing | ✅ | Pure rules + mock |
| Leave | Holiday calendar visible to everyone | 🟡 | HR manages holidays in Settings; employees have no holiday list; no holidays seeded |
| Dashboards | Six role dashboards, clock-in widget, balances, approvals, charts | ✅ | P2/P4/P5 |
| Dashboards | "Who's on leave today" list | 🟡 | Only a count in the attendance summary |
| Reports | Attendance, Late-In, leave, balances, department, employee + CSV | ✅ | P8 |
| Notifications | Center, history, preferences, announcements | ✅ | P6 |
| Imports | Upload → preview → mapping → dry run → execute → history | ✅ | P7 |
| Audit log | Read-only, filters, before/after | ✅ | P8 (no export, D-097) |
| Settings | Company, allocations, holidays, approvals, policy (read-only) | ✅ | P8 |
| Mock layer | One service module per resource, registry switch, latency | ✅ | D-026 |
| Mock layer | Mutations persist across reloads (localStorage) | ❌ | Stores are in memory only |
| Mock layer | 25–50 employees, several departments | ✅ | 28 employees, 6 departments |
| Mock layer | 2–3 months of attendance | 🟡 | 30 days |
| Mock layer | Varied leave requests | 🟡 | 11 requests; nobody is on leave today, no cancelled example |
| API doc | Matches the calls the frontend makes | 🟡 | Needs the new endpoints, fields and a changelog |
| Design | Shell (sidebar, top bar, search, notifications, user menu), states | ✅ | D-072 |
| Design | Dark mode | ✅ n/a | Light theme only is a confirmed decision (D-036, D-072); not added |
| Tests | Vitest unit + component tests | ✅ | 641 passing at start |
| Tests | Playwright E2E | ❌ | P9-T03 not started |

## 2. Work on this branch

| Gap | Resolution | Decision |
|---|---|---|
| Mock data lost on reload; session ends on reload | localStorage persistence of every mock store + demo session; "Reset demo data" | D-098 |
| No quick role switch | "Switch demo user" in the account menu (mock mode) | D-098 |
| Seed too small | ~10 weeks of attendance, 16 leave requests (one person on leave today), 12 seeded holidays | D-102 |
| Correction requests missing | `/attendance/corrections`: request (also from My attendance rows and for missed days), approve/decline with reason, cancel, notifications, audit | D-099 |
| Overtime missing | `overtimeMs` after 18:00, badge and CSV column, tracking only | D-100 |
| No holiday list for employees | `/holidays` read-only page for every role | D-102 |
| No "who's on leave" list | "On leave today" panel on HR, Manager, Senior PM, Associate PM and Team Lead dashboards | D-102 |
| Directory had no export | "Export CSV" of the filtered directory | D-102 |
| HR dashboard headcount was a fixed mock number | Uses the live active headcount | — |
| No E2E suite | Playwright, 22 tests | D-101 |
| API doc out of date | New endpoints/fields + changelog (section T) | — |

## 3. Final checklist (2026-11-29)

All items below run end-to-end on mock data with loading, empty and error states.

| Area | Feature | Status |
|---|---|---|
| Auth | Login, logout, forgot/reset password, invitation, six roles, guards, 403/404 | ✅ |
| Auth | Demo accounts on login, switch demo user, session kept across reloads | ✅ |
| Users / employees | Directory (search, filters, sort, pagination, CSV), profile, create, edit, (de)activate | ✅ |
| Organization | Departments, designations, teams, projects, reporting lines, org chart | ✅ |
| Attendance | Clock in/out, Late-In, early check-out, overtime, missed check-out flag | ✅ |
| Attendance | Standard shift (09:00–18:00, read-only in Settings) | ✅ (multiple shifts not in docs) |
| Attendance | Correction requests + approval; HR direct correction with history | ✅ |
| Attendance | History, calendar, team/org records, filters, CSV | ✅ |
| Leave | Types, balances, ledger, apply, approve/decline, cancel, HR override, allocations | ✅ |
| Leave | Balance checks, no overlap, no self-approval, routing | ✅ |
| Leave | Holiday calendar (everyone) and holiday management (HR) | ✅ |
| Dashboards | Six role dashboards, clock-in widget, balances, approvals, on leave today, charts | ✅ |
| Reports | Attendance, Late-In, leave, balances, department, employee + CSV | ✅ |
| Notifications | Center, history, preferences, announcements, correction notifications | ✅ |
| Imports | Upload → preview → mapping → dry run → execute → history | ✅ |
| Audit log | Read-only, filters, before/after (no export by decision, D-097) | ✅ |
| Settings | Company, allocations, holidays, approvals, policy (read-only) | ✅ |
| Mock layer | Service per resource, single switch, latency, persistence, realistic seed | ✅ |
| API doc | Matches the frontend calls; changelog | ✅ |
| Design | Shell, states, responsive, accessible controls; light theme (D-036) | ✅ |
| Tests | Vitest 665 tests; Playwright 22 E2E tests | ✅ |

Still open (business decisions, not code gaps): Q-ATT-01…08, Q-LEAVE-01…03, Q-APPR-07, Q-AUTH-01…04, Q-IMP-01…05, Q-REP-01, Q-SET-01/02, Q-AUD-01 (provisional rules in `docs/DECISIONS.md`). Not verified: a real Django backend (none exists).
