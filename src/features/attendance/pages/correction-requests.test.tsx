import { cleanup, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { appDateKey, shiftDateKey } from '@/lib/datetime'
import { renderApp } from '@/test/render'

/** The most recent weekday before today (always a requestable past day). */
function lastWeekday() {
  let day = shiftDateKey(appDateKey(new Date()), -1)
  while ([0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) day = shiftDateKey(day, -1)
  return day
}

describe('attendance correction requests (D-099)', () => {
  it('employee requests a correction and the manager approves it', async () => {
    const day = lastWeekday()
    await renderApp('/attendance/corrections', { signedInAs: 'employee' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Attendance corrections' }))
    // Employees have no review tab.
    expect(screen.queryByRole('tab', { name: 'To review' })).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Request a correction' }))
    const dialog = await screen.findByRole('dialog')
    const date = within(dialog).getByLabelText('Day')
    await userEvent.clear(date)
    await userEvent.type(date, day)
    await userEvent.type(within(dialog).getByLabelText('Check-in'), '08:55')
    await userEvent.type(within(dialog).getByLabelText('Check-out'), '18:10')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send request' }))
    // Validation: the reason is required.
    expect(await within(dialog).findByText(/Explain what happened/)).toBeInTheDocument()
    await userEvent.type(
      within(dialog).getByLabelText('What happened? (required)'),
      'Forgot to check out after the client call.',
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send request' }))
    const mine = await screen.findByRole('list', { name: 'My requests' })
    expect(within(mine).getByText('Pending')).toBeInTheDocument()
    expect(within(mine).getByText(/Decides: Imran Demo/)).toBeInTheDocument()

    cleanup()
    await renderApp('/attendance/corrections', { signedInAs: 'manager' })
    const toReview = await screen.findByRole('list', { name: 'Requests to review' })
    await userEvent.click(within(toReview).getByRole('button', { name: /^Approve correction/ }))
    const confirm = await screen.findByRole('alertdialog')
    await userEvent.click(within(confirm).getByRole('button', { name: 'Approve' }))
    expect(await screen.findByText('Nothing to review')).toBeInTheDocument()

    cleanup()
    await renderApp('/attendance/corrections', { signedInAs: 'employee' })
    const after = await screen.findByRole('list', { name: 'My requests' })
    expect(within(after).getByText('Approved')).toBeInTheDocument()
  })

  it('a decline needs a reason', async () => {
    const day = lastWeekday()
    await renderApp('/attendance/corrections', { signedInAs: 'employee' })
    await userEvent.click(await screen.findByRole('button', { name: 'Request a correction' }))
    const dialog = await screen.findByRole('dialog')
    const date = within(dialog).getByLabelText('Day')
    await userEvent.clear(date)
    await userEvent.type(date, day)
    await userEvent.type(within(dialog).getByLabelText('Check-in'), '09:05')
    await userEvent.type(
      within(dialog).getByLabelText('What happened? (required)'),
      'Badge reader failed.',
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send request' }))
    await screen.findByRole('list', { name: 'My requests' })

    cleanup()
    await renderApp('/attendance/corrections', { signedInAs: 'hr_admin' })
    const toReview = await screen.findByRole('list', { name: 'Requests to review' })
    await userEvent.click(within(toReview).getByRole('button', { name: /^Decline correction/ }))
    const confirm = await screen.findByRole('alertdialog')
    const button = within(confirm).getByRole('button', { name: 'Decline' })
    expect(button).toBeDisabled()
    await userEvent.type(within(confirm).getByLabelText(/Reason/), 'Times match the door log.')
    expect(button).toBeEnabled()
    await userEvent.click(button)
    expect(await screen.findByText('Nothing to review')).toBeInTheDocument()
  })
})
