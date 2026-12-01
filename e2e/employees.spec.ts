import { expect, test } from '@playwright/test'
import { signIn } from './helpers.ts'

test('HR creates an employee and then edits them', async ({ page }) => {
  await signIn(page, 'hr_admin')
  await page.goto('/employees')
  await page.getByRole('link', { name: 'Add employee' }).click()
  await page.getByLabel('First name').fill('Noor')
  await page.getByLabel('Last name').fill('Example')
  await page.getByLabel('Work email').fill('noor.example@formbaxhr.test')
  await page.getByLabel('Department').selectOption({ label: 'Engineering' })
  await page.getByLabel('Designation').selectOption({ label: 'Software Engineer' })
  await page.getByLabel('Joining date').fill('2026-12-15')
  await page.getByRole('button', { name: 'Create employee and send invitation' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Noor Example' })).toBeVisible()
  await expect(page.getByText('Invitation sent')).toBeVisible()

  await page.getByRole('link', { name: 'Edit' }).click()
  await page.getByLabel('Phone (optional)').fill('+92 300 0000000')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Noor Example' })).toBeVisible()
  await expect(page.getByText('+92 300 0000000')).toBeVisible()

  // The directory reflects the change, and survives a reload (mock persistence, D-098).
  await page.reload()
  await page.goto('/employees?q=noor')
  await expect(page.getByRole('table').getByRole('link', { name: 'Noor Example' })).toBeVisible()
})

test('mobile navigation works on a phone @mobile', async ({ page }) => {
  await signIn(page, 'employee')
  await page
    .getByRole('button', { name: /open navigation|menu/i })
    .first()
    .click()
  await page.getByRole('link', { name: 'My leave' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'My leave' })).toBeVisible()
})
