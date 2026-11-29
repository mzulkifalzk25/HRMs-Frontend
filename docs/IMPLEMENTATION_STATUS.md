# FormbaxHR — Implementation Status (frontend, mock mode)

> Gap analysis against `docs/` (plan, decisions, API spec). Created 2026-11-29 on `feat/frontend-completion`, before coding; updated as items land.
> ✅ done (screen exists, works end-to-end on mock data, loading/empty/error states) · 🟡 partial · ❌ missing.
> Everything runs on mock services (`VITE_USE_MOCK_API=true`). No real backend exists yet.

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

Tracked in section 3 below as items land (with commit references in the final report).

## 3. Final checklist

(updated at the end of the branch)
