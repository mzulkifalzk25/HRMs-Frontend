// Attendance correction requests (provisional D-099, Q-ATT-04 still open). Pure rules shared by
// the UI and the mock backend; the Django backend is authoritative.
// - Anyone may ask to correct their own attendance for today or an earlier day, including a day
//   without a record (a missed punch). One pending request per person and day.
// - The requester's active manager(s) decide; without one, an HR Administrator decides.
//   HR may decide any request except their own. Nobody approves their own request (D-068 spirit).
// - Approval applies the requested times to the record (creating it if missing) and is audited
//   like an HR correction (D-058); a decline needs a reason.
import type { Role } from '@/features/authentication/types'

export type CorrectionPerson = {
  id: string
  role: Role
  status: 'invited' | 'active' | 'inactive'
  managerIds: readonly string[]
}

/** Who is asked to decide a request from `requesterId`. */
export function correctionDeciderIds(
  requesterId: string,
  people: readonly CorrectionPerson[],
): string[] {
  const byId = new Map(people.map((p) => [p.id, p]))
  const requester = byId.get(requesterId)
  if (!requester) return []
  const managers = requester.managerIds.filter(
    (id) => id !== requesterId && byId.get(id)?.status === 'active',
  )
  if (managers.length > 0) return managers
  return people
    .filter((p) => p.role === 'hr_admin' && p.status === 'active' && p.id !== requesterId)
    .map((p) => p.id)
}

export function canDecideCorrection(
  viewer: { id: string; role: Role },
  request: { employeeId: string; deciderIds: readonly string[]; status: string },
): boolean {
  if (request.status !== 'pending' || viewer.id === request.employeeId) return false
  return viewer.role === 'hr_admin' || request.deciderIds.includes(viewer.id)
}

/** Requests are for today or earlier (Karachi dates as YYYY-MM-DD compare as strings). */
export function isRequestableDate(date: string, today: string): boolean {
  return date <= today
}
