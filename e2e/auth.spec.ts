import { expect, test } from '@playwright/test'
import { DEMO, signIn, type DemoRole } from './helpers.ts'

test.describe('login per role', () => {
  for (const role of Object.keys(DEMO) as DemoRole[]) {
    test(`${role} signs in and lands on their dashboard`, async ({ page }) => {
      await signIn(page, role)
      await expect(page.getByRole('button', { name: /^Mock data/ })).toBeVisible()
    })
  }

  test('wrong password is refused without saying which part was wrong', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill(DEMO.employee.email)
    await page.getByLabel('Password', { exact: true }).fill('not-the-password')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.')
  })

  test('the demo session and data survive a page reload', async ({ page }) => {
    await signIn(page, 'employee')
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'Welcome back, Ali' })).toBeVisible()
  })
})

test.describe('unauthorized pages are blocked (UX only, D-027)', () => {
  test('signed-out visitors are sent to the login page with a return path', async ({ page }) => {
    await page.goto('/leave')
    await expect(page).toHaveURL(/\/login\?redirect=%2Fleave/)
  })

  const blocked: Array<[DemoRole, string]> = [
    ['employee', '/employees'],
    ['employee', '/attendance/records'],
    ['employee', '/reports'],
    ['employee', '/settings'],
    ['manager', '/audit'],
    ['team_lead', '/imports'],
  ]
  for (const [role, path] of blocked) {
    test(`${role} cannot open ${path}`, async ({ page }) => {
      await signIn(page, role)
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1, name: 'Access denied' })).toBeVisible()
    })
  }

  test('employees do not see admin navigation', async ({ page }) => {
    await signIn(page, 'employee')
    const nav = page.getByRole('navigation', { name: /main/i })
    await expect(nav.getByRole('link', { name: 'My attendance' })).toBeVisible()
    await expect(nav.getByRole('link', { name: 'Employees' })).toHaveCount(0)
    await expect(nav.getByRole('link', { name: 'Settings' })).toHaveCount(0)
  })
})
