import { expect, test } from '@playwright/test'
import { karachiToday, signIn, switchUser } from './helpers.ts'

test('employee clocks in and out from the dashboard', async ({ page }) => {
  await signIn(page, 'employee')
  await page.getByRole('button', { name: 'Check in' }).click()
  await expect(page.getByText(/^Checked in at/)).toBeVisible()
  await page.getByRole('button', { name: 'Check out' }).click()
  await expect(page.getByText(/^Checked out at/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Check in' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Check out' })).toHaveCount(0)
})

test('attendance correction request is approved by the manager', async ({ page }) => {
  await signIn(page, 'employee')
  await page.goto('/attendance/corrections')
  await page.getByRole('button', { name: 'Request a correction' }).click()
  const dialog = page.getByRole('dialog')
  // Today: the demo employee has not checked in yet, so this is a missed punch.
  const today = karachiToday()
  await dialog.getByLabel('Day').fill(today)
  await dialog.getByLabel('Check-in').fill('08:55')
  await dialog.getByLabel('Check-out').fill('18:10')
  await dialog
    .getByLabel('What happened? (required)')
    .fill('Forgot to check out after the client call.')
  await dialog.getByRole('button', { name: 'Send request' }).click()
  const mine = page.getByRole('list', { name: 'My requests' })
  await expect(mine.getByText('Pending', { exact: true })).toBeVisible()

  await switchUser(page, 'manager')
  await page.goto('/attendance/corrections')
  const toReview = page.getByRole('list', { name: 'Requests to review' })
  await toReview.getByRole('button', { name: /^Approve correction for Ali Demo/ }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Approve' }).click()
  await expect(page.getByText('Nothing to review')).toBeVisible()

  await switchUser(page, 'employee')
  await page.goto('/attendance/corrections')
  await expect(
    page.getByRole('list', { name: 'My requests' }).getByText('Approved', { exact: true }),
  ).toBeVisible()
  await page.goto('/attendance')
  const history = page.getByRole('table', { name: 'My attendance history' })
  const [y, m, d] = today.split('-').map(Number)
  const label = new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, d)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const row = history.getByRole('row', { name: new RegExp(label) })
  await expect(row.getByText('Corrected')).toBeVisible()
  await expect(row.getByText('6:10:00 PM')).toBeVisible()
})
