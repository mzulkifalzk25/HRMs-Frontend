import { expect, type Page } from '@playwright/test'

export const DEMO = {
  hr_admin: { email: 'hr.admin@formbaxhr.test', dashboard: '/dashboard/hr', name: 'Sana' },
  manager: { email: 'manager@formbaxhr.test', dashboard: '/dashboard/manager', name: 'Imran' },
  senior_pm: {
    email: 'senior.pm@formbaxhr.test',
    dashboard: '/dashboard/senior-pm',
    name: 'Farah',
  },
  associate_pm: {
    email: 'associate.pm@formbaxhr.test',
    dashboard: '/dashboard/associate-pm',
    name: 'Usman',
  },
  team_lead: {
    email: 'team.lead@formbaxhr.test',
    dashboard: '/dashboard/team-lead',
    name: 'Zainab',
  },
  employee: { email: 'employee@formbaxhr.test', dashboard: '/dashboard/employee', name: 'Ali' },
} as const
export type DemoRole = keyof typeof DEMO

// The E2E suite runs on the real clock: Playwright's clock emulation patches Date in a way that
// breaks @date-fns/tz (TZDate), so dates are computed relative to today in Pakistan time.
const PKT = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' })

/** Today's date in Asia/Karachi as YYYY-MM-DD. */
export const karachiToday = () => PKT.format(new Date())

export function shiftDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

const isWeekday = (date: string) => ![0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay())
/** Fixed-date company holidays seeded in mock mode (settings-store.ts). */
const HOLIDAYS = ['02-05', '03-23', '05-01', '08-14', '11-09', '12-25']

/** Two consecutive working days, at least three days ahead (no weekend or seeded holiday). */
export function nextTwoWorkdays(from = karachiToday()): [string, string] {
  let day = shiftDays(from, 3)
  const free = (d: string) => isWeekday(d) && !HOLIDAYS.includes(d.slice(5))
  while (!(free(day) && free(shiftDays(day, 1)))) day = shiftDays(day, 1)
  return [day, shiftDays(day, 1)]
}

/** Signs in through the mock-mode demo account panel on the login page. */
export async function signIn(page: Page, role: DemoRole) {
  if (!page.url().includes('/login')) await page.goto('/login')
  await page.getByRole('button', { name: DEMO[role].email }).click()
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(new RegExp(`${DEMO[role].dashboard}$`))
  await expect(
    page.getByRole('heading', { level: 1, name: `Welcome back, ${DEMO[role].name}` }),
  ).toBeVisible()
}

/** Account menu → "Switch demo user" (mock mode); the mock data stays as it is. */
export async function switchUser(page: Page, role: DemoRole) {
  await page.getByRole('button', { name: /^Account menu for/ }).click()
  await page.getByRole('menuitem', { name: 'Switch demo user' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await signIn(page, role)
}
