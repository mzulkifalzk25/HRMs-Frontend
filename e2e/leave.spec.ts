import { expect, test, type Page } from '@playwright/test'
import { karachiToday, nextTwoWorkdays, shiftDays, signIn, switchUser } from './helpers.ts'

/** Remaining casual days shown on My leave ("6of 7 left"). */
async function casualLeft(page: Page): Promise<number> {
  await page.goto('/leave')
  const card = page
    .getByRole('list', { name: 'Leave balances' })
    .getByRole('listitem')
    .filter({ hasText: 'Casual' })
  await expect(card).toContainText('left')
  const match = /(\d+)of \d+ left/.exec((await card.textContent()) ?? '')
  return Number(match?.[1])
}

test('apply for leave, manager approves, balance goes down', async ({ page }) => {
  const [start, end] = nextTwoWorkdays()
  test.skip(start.slice(0, 4) !== karachiToday().slice(0, 4), 'dates fall in the next leave year')
  await signIn(page, 'employee')
  const before = await casualLeft(page)

  await page.goto('/leave/apply')
  await page.getByLabel('Leave type').selectOption('casual')
  await page.getByLabel('Start date').fill(start)
  await page.getByLabel('End date').fill(end)
  await page.getByLabel('Reason').fill('Family wedding out of town.')
  await page.getByRole('button', { name: 'Submit request' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Casual leave' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Details' }).getByText('Pending')).toBeVisible()

  await switchUser(page, 'manager')
  await page.goto('/leave/approvals')
  const inbox = page.getByRole('table', { name: 'Waiting for you' })
  await inbox.getByRole('link', { name: /Open Ali Demo, Casual leave/ }).click()
  await page.getByRole('button', { name: 'Approve' }).click()
  const confirm = page.getByRole('alertdialog')
  await expect(confirm).toContainText('2 days will be deducted from Casual leave.')
  await confirm.getByRole('button', { name: 'Approve' }).click()
  await expect(page.getByRole('region', { name: 'Details' }).getByText('Approved')).toBeVisible()

  await switchUser(page, 'employee')
  expect(await casualLeft(page)).toBe(before - 2)
})

test('a request larger than the remaining balance is refused', async ({ page }) => {
  await signIn(page, 'employee')
  await page.goto('/leave/apply')
  await page.getByLabel('Leave type').selectOption('casual')
  // About 15 working days: more than any casual balance (7), within one leave year (D-090).
  const start = karachiToday()
  const end = shiftDays(start, 20)
  test.skip(end.slice(0, 4) !== start.slice(0, 4), 'range would cross into the next leave year')
  await page.getByLabel('Start date').fill(start)
  await page.getByLabel('End date').fill(end)
  await page.getByLabel('Reason').fill('Long trip abroad.')
  await expect(
    page.getByText(/This request needs \d+ days, but only \d+ days? remain/),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Submit request' }).click()
  await expect(page).toHaveURL(/\/leave\/apply$/)
})
