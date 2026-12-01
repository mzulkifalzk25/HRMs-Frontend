// In-memory attendance "backend" for mock mode (P4-T03, D-080). FICTIONAL data. It applies the
// same pure policy as the UI (features/attendance/lib/policy.ts) in Asia/Karachi, like the Django
// backend will (D-028), and behaves like a server: single session per day (provisional Q-ATT-03),
// 409 on duplicate check-in/out, HR-only corrections with a mandatory reason and audit entries,
// scoping identical to the employee directory, 404 outside the scope.
import {
  attendanceDate,
  classifyCheckIn,
  classifyCheckOut,
  overtimeMs,
  workingDurationMs,
} from '@/features/attendance/lib/policy'
import type {
  AttendanceListQuery,
  AttendanceRecord,
  AttendanceSummary,
  CorrectionEntry,
  CorrectionInput,
  CorrectionRequest,
  CorrectionRequestInput,
  CorrectionRequestQuery,
  TodayAttendance,
} from '@/features/attendance/schemas/attendance.schema'
import {
  canDecideCorrection,
  correctionDeciderIds,
  isRequestableDate,
} from '@/features/attendance/lib/correction-requests'
import { remindersDue, type DueReminder } from '@/features/notifications/lib/reminder-rules'
import { CORRECTION_REASON_MIN_LENGTH } from '@/features/attendance/schemas/attendance.schema'
import {
  appDateKey,
  appWallClockToInstant,
  formatAppTime,
  shiftDateKey,
  toAppIsoString,
  toAppZone,
} from '@/lib/datetime'
import { ApiError } from '@/services/api'
import type { Page } from '@/types/api'
import { mockHrStore, type HrStore } from './hr-store'
import { mockAuditStore } from './audit-store'
import { mockLeaveStore } from './leave-store'
import { mockNotificationStore } from './notification-store'
import { getMockViewer, type MockViewer } from './mock-session'

/** About two and a half months of history (weekdays only), so reports and trends have depth. */
const HISTORY_DAYS = 75
/** Demo login accounts start each day not checked in, so the check-in flow can be tried. */
const DEMO_ACCOUNT = /^u-/

/** Deterministic 0..1 value per (seed text) — stable mock data without Math.random. */
function hash01(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return ((h >>> 0) % 10_000) / 10_000
}

const pad = (n: number) => String(n).padStart(2, '0')
const clock = (minutes: number, seconds = 0) =>
  `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}:${pad(seconds)}`

const err = (
  status: number,
  code: string,
  message: string,
  fieldErrors?: Record<string, string[]>,
) => new ApiError({ status, code, message, fieldErrors })

/** Approved leave lookup (the leave backend), used for the "on leave" count. */
type LeaveLookup = { isOnLeave(employeeId: string, date: string): boolean }

/** A correction request as the backend keeps it (decider ids are not sent to clients). */
type StoredRequest = Omit<CorrectionRequest, 'deciderNames' | 'allowedActions'> & {
  deciderIds: string[]
}

export function createAttendanceStore(
  options: { hr?: HrStore; now?: () => Date; leave?: LeaveLookup } = {},
) {
  const hr = options.hr ?? mockHrStore
  const leave = options.leave ?? mockLeaveStore
  const now = options.now ?? (() => new Date())
  let records = new Map<string, AttendanceRecord>()
  let corrections: CorrectionEntry[] = []
  let requests: StoredRequest[] = []
  let counter = 0

  function build(
    person: { id: string; name: string; departmentName: string | null },
    date: string,
    checkInAt: string | null,
    checkOutAt: string | null,
    corrected = false,
  ): AttendanceRecord {
    return {
      id: `att-${person.id}-${date}`,
      employeeId: person.id,
      employeeName: person.name,
      departmentName: person.departmentName,
      date,
      checkInAt,
      checkOutAt,
      checkInStatus: checkInAt ? classifyCheckIn(checkInAt) : null,
      checkOutStatus: checkOutAt ? classifyCheckOut(checkOutAt) : null,
      durationMs: workingDurationMs(checkInAt, checkOutAt),
      overtimeMs: overtimeMs(checkOutAt),
      corrected,
    }
  }

  function seed() {
    records = new Map()
    corrections = []
    requests = []
    counter = 0
    const today = appDateKey(now())
    const nowMs = now().getTime()
    const people = hr.attendancePeople()
    for (let offset = HISTORY_DAYS; offset >= 0; offset -= 1) {
      const date = shiftDateKey(today, -offset)
      // Mock data only covers Monday–Friday. This is sample data, not a weekend rule (Q-ATT-05).
      const weekday = toAppZone(appWallClockToInstant(date, '12:00')).getDay()
      if (weekday === 0 || weekday === 6) continue
      for (const person of people) {
        if (person.status === 'invited' || person.joiningDate > date) continue
        if (person.status === 'inactive' && offset < 10) continue
        if (offset === 0 && DEMO_ACCOUNT.test(person.id)) continue
        const r = hash01(`${person.id}|${date}`)
        if (r < 0.07) continue // no record that day (definition of absent is open, Q-ATT-02)
        const inMinutes = 8 * 60 + 35 + Math.floor(hash01(`${person.id}|${date}|in`) * 60) // 08:35–09:34
        const checkIn = appWallClockToInstant(date, clock(inMinutes, Math.floor(r * 59)))
        if (checkIn.getTime() > nowMs) continue
        const outMinutes = 17 * 60 + 30 + Math.floor(hash01(`${person.id}|${date}|out`) * 90) // 17:30–18:59
        const checkOut = appWallClockToInstant(date, clock(outMinutes, Math.floor(r * 47)))
        const forgot = offset > 0 && r > 0.96 // forgotten checkout → incomplete (Q-ATT-06)
        const closed = !forgot && checkOut.getTime() <= nowMs
        const record = build(
          person,
          date,
          toAppIsoString(checkIn),
          closed ? toAppIsoString(checkOut) : null,
        )
        records.set(record.id, record)
      }
    }
  }
  seed()

  function viewer() {
    const v = getMockViewer()
    if (!v) throw err(401, 'unauthorized', 'Your session has expired. Please sign in again.')
    return v
  }
  const personOf = (id: string) => hr.attendancePeople().find((p) => p.id === id)
  const canSee = (recordEmployeeId: string) => {
    const v = viewer()
    if (v.id === recordEmployeeId) return true
    const scope = hr.visibleEmployeeIds()
    return scope === null || scope.has(recordEmployeeId)
  }
  const todayKey = () => appDateKey(now())

  function todayRecord(employeeId: string): AttendanceRecord | null {
    return records.get(`att-${employeeId}-${todayKey()}`) ?? null
  }

  /** Validates and applies new times to a day (creating the record if missing), with audit. */
  function applyCorrection(
    employeeId: string,
    date: string,
    input: CorrectionInput,
    actorId: string,
  ): AttendanceRecord {
    const id = `att-${employeeId}-${date}`
    const current = records.get(id) ?? null
    const errors: Record<string, string[]> = {}
    if (input.reason.trim().length < CORRECTION_REASON_MIN_LENGTH)
      errors.reason = ['Give a reason for this correction.']
    if (!input.checkInAt && input.checkOutAt)
      errors.checkInAt = ['A check-out needs a check-in time.']
    for (const [field, value] of [
      ['checkInAt', input.checkInAt],
      ['checkOutAt', input.checkOutAt],
    ] as const) {
      if (value && attendanceDate(value) !== date)
        errors[field] = ['The time must be on the same day as the record.']
    }
    if (
      input.checkInAt &&
      input.checkOutAt &&
      new Date(input.checkOutAt) <= new Date(input.checkInAt)
    ) {
      errors.checkOutAt = ['Check-out must be after check-in.']
    }
    if (Object.keys(errors).length > 0)
      throw err(400, 'validation_error', 'Some fields are not valid.', errors)
    const person = personOf(employeeId)
    const actor = personOf(actorId)
    if (!person) throw err(404, 'not_found', 'The requested item was not found.')
    const updated = build(person, date, input.checkInAt, input.checkOutAt, true)
    records.set(id, updated)
    counter += 1
    const t = (iso: string | null) => (iso ? formatAppTime(iso, { seconds: true }) : 'none')
    mockAuditStore.record({
      actorId,
      actorName: actor?.name ?? 'HR',
      action: 'corrected',
      entity: 'attendance',
      entityId: id,
      entityLabel: `${person.name}, ${date}`,
      reason: input.reason.trim(),
      before: {
        'Check-in': t(current?.checkInAt ?? null),
        'Check-out': t(current?.checkOutAt ?? null),
      },
      after: { 'Check-in': t(updated.checkInAt), 'Check-out': t(updated.checkOutAt) },
    })
    corrections.unshift({
      id: `cor-${counter}`,
      recordId: id,
      actorName: actor?.name ?? 'HR',
      at: toAppIsoString(now()),
      reason: input.reason.trim(),
      before: { checkInAt: current?.checkInAt ?? null, checkOutAt: current?.checkOutAt ?? null },
      after: { checkInAt: updated.checkInAt, checkOutAt: updated.checkOutAt },
    })
    return updated
  }

  const nameOfPerson = (id: string) => personOf(id)?.name ?? 'Unknown'

  function publicRequest(r: StoredRequest, v: MockViewer): CorrectionRequest {
    const { deciderIds, ...rest } = r
    const allowedActions: CorrectionRequest['allowedActions'] = []
    if (canDecideCorrection(v, r)) allowedActions.push('approve', 'decline')
    if (r.status === 'pending' && r.employeeId === v.id) allowedActions.push('cancel')
    return {
      ...rest,
      current: { ...r.current },
      requested: { ...r.requested },
      deciderNames: deciderIds.map(nameOfPerson),
      allowedActions,
    }
  }

  function findRequest(id: string) {
    const v = viewer()
    const r = requests.find((x) => x.id === id)
    const visible =
      r && (r.employeeId === v.id || v.role === 'hr_admin' || r.deciderIds.includes(v.id))
    if (!r || !visible) throw err(404, 'not_found', 'The requested item was not found.')
    return { r, v }
  }

  function notifyPeople(
    recipientIds: readonly string[],
    input: { type: 'approval_required' | 'correction_decided'; title: string; body: string },
    actorId: string,
  ) {
    for (const recipientId of recipientIds) {
      if (recipientId === actorId) continue // nobody is notified of their own action (D-094)
      mockNotificationStore.notify({
        recipientId,
        ...input,
        link: '/attendance/corrections',
        actorName: nameOfPerson(actorId),
      })
    }
  }

  return {
    reset: seed,
    snapshot: () => ({ records: [...records.values()], corrections, requests, counter }),
    restore(state: {
      records: AttendanceRecord[]
      corrections: CorrectionEntry[]
      requests: StoredRequest[]
      counter: number
    }) {
      records = new Map(state.records.map((r) => [r.id, r]))
      corrections = state.corrections
      requests = state.requests
      counter = state.counter
    },

    /** Historical attendance import (P7, mock backend only). */
    hasRecord(employeeId: string, date: string): boolean {
      return records.has(`att-${employeeId}-${date}`)
    },
    importDay(input: {
      employeeId: string
      date: string
      checkIn: string
      checkOut: string | null
    }) {
      const person = personOf(input.employeeId)
      if (!person) throw err(404, 'not_found', 'Employee not found.')
      if (records.has(`att-${input.employeeId}-${input.date}`))
        throw err(409, 'duplicate', 'An attendance record already exists for this day.')
      const at = (time: string) => toAppIsoString(appWallClockToInstant(input.date, time))
      const record = build(
        person,
        input.date,
        at(input.checkIn),
        input.checkOut ? at(input.checkOut) : null,
      )
      records.set(record.id, record)
      return record
    },

    /** Reminders due now for one person (D-093), delivered by the notification backend. */
    remindersFor(employeeId: string): DueReminder[] {
      const person = personOf(employeeId)
      if (!person) return []
      const today = todayKey()
      return remindersDue({
        now: now(),
        today,
        active: person.status === 'active',
        checkedInToday: records.has(`att-${employeeId}-${today}`),
        onLeaveToday: leave.isOnLeave(employeeId, today),
        records: [...records.values()].filter((r) => r.employeeId === employeeId),
      })
    },

    today(): TodayAttendance {
      const v = viewer()
      return { date: todayKey(), record: todayRecord(v.id) }
    },

    checkIn(): AttendanceRecord {
      const v = viewer()
      const person = personOf(v.id)
      if (!person) throw err(404, 'not_found', 'Your employee record was not found.')
      if (todayRecord(v.id))
        throw err(409, 'already_checked_in', 'You have already checked in today.')
      const at = now()
      const record = build(person, attendanceDate(at), toAppIsoString(at), null)
      records.set(record.id, record)
      return record
    },

    checkOut(): AttendanceRecord {
      const v = viewer()
      const current = todayRecord(v.id)
      if (!current?.checkInAt) throw err(400, 'not_checked_in', 'Check in before checking out.')
      if (current.checkOutAt)
        throw err(409, 'already_checked_out', 'You have already checked out today.')
      const person = personOf(v.id)
      if (!person) throw err(404, 'not_found', 'Your employee record was not found.')
      const record = build(
        person,
        current.date,
        current.checkInAt,
        toAppIsoString(now()),
        current.corrected,
      )
      records.set(record.id, record)
      return record
    },

    mine(from: string, to: string): AttendanceRecord[] {
      const v = viewer()
      return [...records.values()]
        .filter((r) => r.employeeId === v.id && r.date >= from && r.date <= to)
        .sort((a, b) => b.date.localeCompare(a.date))
    },

    list(query: AttendanceListQuery): Page<AttendanceRecord> {
      const v = viewer()
      if (v.role === 'employee')
        throw err(403, 'forbidden', 'You do not have permission to do this.')
      const scope = hr.visibleEmployeeIds()
      const people = new Map(hr.attendancePeople().map((p) => [p.id, p]))
      const today = todayKey()
      let rows = [...records.values()].filter(
        (r) =>
          (scope === null || scope.has(r.employeeId)) && r.date >= query.from && r.date <= query.to,
      )
      if (query.employeeId) rows = rows.filter((r) => r.employeeId === query.employeeId)
      if (query.departmentId)
        rows = rows.filter((r) => people.get(r.employeeId)?.departmentId === query.departmentId)
      if (query.teamId)
        rows = rows.filter((r) =>
          people.get(r.employeeId)?.teamIds.includes(query.teamId as string),
        )
      if (query.filter === 'late') rows = rows.filter((r) => r.checkInStatus === 'late')
      if (query.filter === 'incomplete')
        rows = rows.filter((r) => r.checkInAt && !r.checkOutAt && r.date < today)
      if (query.filter === 'corrected') rows = rows.filter((r) => r.corrected)
      rows.sort(
        (a, b) => b.date.localeCompare(a.date) || a.employeeName.localeCompare(b.employeeName),
      )
      const start = (query.page - 1) * query.pageSize
      return {
        count: rows.length,
        next: start + query.pageSize < rows.length ? `?page=${query.page + 1}` : null,
        previous: query.page > 1 ? `?page=${query.page - 1}` : null,
        results: rows.slice(start, start + query.pageSize),
      }
    },

    get(id: string): AttendanceRecord {
      const record = records.get(id)
      if (!record || !canSee(record.employeeId))
        throw err(404, 'not_found', 'The requested item was not found.')
      return record
    },

    correct(id: string, input: CorrectionInput): AttendanceRecord {
      const v = viewer()
      if (v.role !== 'hr_admin')
        throw err(403, 'forbidden', 'You do not have permission to do this.')
      const current = records.get(id)
      if (!current) throw err(404, 'not_found', 'The requested item was not found.')
      return applyCorrection(current.employeeId, current.date, input, v.id)
    },

    // Correction requests (provisional D-099) ------------------------------------------------

    listRequests(query: CorrectionRequestQuery): Page<CorrectionRequest> {
      const v = viewer()
      let rows = requests.filter((r) =>
        query.scope === 'mine'
          ? r.employeeId === v.id
          : r.employeeId !== v.id && (v.role === 'hr_admin' || r.deciderIds.includes(v.id)),
      )
      if (query.status) rows = rows.filter((r) => r.status === query.status)
      rows = [...rows].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
      const start = (query.page - 1) * query.pageSize
      return {
        count: rows.length,
        next: start + query.pageSize < rows.length ? `?page=${query.page + 1}` : null,
        previous: query.page > 1 ? `?page=${query.page - 1}` : null,
        results: rows.slice(start, start + query.pageSize).map((r) => publicRequest(r, v)),
      }
    },

    requestCorrection(input: CorrectionRequestInput): CorrectionRequest {
      const v = viewer()
      const person = personOf(v.id)
      if (!person) throw err(404, 'not_found', 'Your employee record was not found.')
      const errors: Record<string, string[]> = {}
      if (!isRequestableDate(input.date, todayKey()))
        errors.date = ['Pick today or an earlier day.']
      if (input.reason.trim().length < CORRECTION_REASON_MIN_LENGTH)
        errors.reason = ['Explain what happened (at least 5 characters).']
      for (const [field, value] of [
        ['checkInAt', input.checkInAt],
        ['checkOutAt', input.checkOutAt],
      ] as const) {
        if (value && attendanceDate(value) !== input.date)
          errors[field] = ['The time must be on the chosen day.']
      }
      if (input.checkOutAt && new Date(input.checkOutAt) <= new Date(input.checkInAt))
        errors.checkOutAt = ['Check-out must be after check-in.']
      if (Object.keys(errors).length > 0)
        throw err(400, 'validation_error', 'Some fields are not valid.', errors)
      if (
        requests.some(
          (r) => r.employeeId === v.id && r.date === input.date && r.status === 'pending',
        )
      ) {
        throw err(409, 'duplicate_request', 'You already have a pending request for this day.')
      }
      const deciderIds = correctionDeciderIds(v.id, hr.leaveOrg().people)
      if (deciderIds.length === 0)
        throw err(409, 'no_decider', 'Nobody can review this request yet. Contact HR.')
      const current = records.get(`att-${v.id}-${input.date}`) ?? null
      counter += 1
      const stored: StoredRequest = {
        id: `acr-${counter}`,
        employeeId: v.id,
        employeeName: person.name,
        date: input.date,
        current: { checkInAt: current?.checkInAt ?? null, checkOutAt: current?.checkOutAt ?? null },
        requested: { checkInAt: input.checkInAt, checkOutAt: input.checkOutAt },
        reason: input.reason.trim(),
        status: 'pending',
        submittedAt: toAppIsoString(now()),
        deciderIds,
        decidedAt: null,
        decidedByName: null,
        decisionNote: null,
      }
      requests.push(stored)
      notifyPeople(
        deciderIds,
        {
          type: 'approval_required',
          title: `${person.name} asks for an attendance correction`,
          body: `For ${input.date}: ${stored.reason}`,
        },
        v.id,
      )
      return publicRequest(stored, v)
    },

    decideRequest(id: string, decision: 'approve' | 'decline', note?: string): CorrectionRequest {
      const { r, v } = findRequest(id)
      if (r.status !== 'pending')
        throw err(409, 'already_decided', 'This request has already been decided.')
      if (!canDecideCorrection(v, r))
        throw err(403, 'forbidden', 'You do not have permission to do this.')
      const text = note?.trim() ?? ''
      if (decision === 'decline' && text.length < CORRECTION_REASON_MIN_LENGTH)
        throw err(400, 'validation_error', 'Some fields are not valid.', {
          note: ['Give a reason for declining (at least 5 characters).'],
        })
      if (decision === 'approve') {
        applyCorrection(
          r.employeeId,
          r.date,
          {
            checkInAt: r.requested.checkInAt,
            checkOutAt: r.requested.checkOutAt,
            reason: `Correction request approved: ${r.reason}`,
          },
          v.id,
        )
      }
      r.status = decision === 'approve' ? 'approved' : 'declined'
      r.decidedAt = toAppIsoString(now())
      r.decidedByName = nameOfPerson(v.id)
      r.decisionNote = text || null
      notifyPeople(
        [r.employeeId],
        {
          type: 'correction_decided',
          title: `Your attendance correction for ${r.date} was ${r.status}`,
          body: r.decisionNote ?? '',
        },
        v.id,
      )
      return publicRequest(r, v)
    },

    cancelRequest(id: string): CorrectionRequest {
      const { r, v } = findRequest(id)
      if (r.employeeId !== v.id)
        throw err(403, 'forbidden', 'You do not have permission to do this.')
      if (r.status !== 'pending')
        throw err(409, 'already_decided', 'This request has already been decided.')
      r.status = 'cancelled'
      r.decidedAt = toAppIsoString(now())
      r.decidedByName = nameOfPerson(v.id)
      return publicRequest(r, v)
    },

    /** Visible to anyone who may see the record (provisional; audit visibility is Q-AUD-01). */
    corrections(recordId: string): CorrectionEntry[] {
      this.get(recordId)
      return corrections.filter((c) => c.recordId === recordId)
    },

    summary(): AttendanceSummary {
      const v = viewer()
      const scope = v.role === 'employee' ? new Set([v.id]) : hr.visibleEmployeeIds()
      const today = todayKey()
      const people = hr
        .attendancePeople()
        .filter((p) => p.status === 'active' && (scope === null || scope.has(p.id)))
      const todays = people
        .map((p) => records.get(`att-${p.id}-${today}`))
        .filter((r) => r !== undefined)
      const incomplete = [...records.values()].filter(
        (r) =>
          r.checkInAt &&
          !r.checkOutAt &&
          r.date < today &&
          people.some((p) => p.id === r.employeeId),
      ).length
      const checkedIn = new Set(todays.map((r) => r.employeeId))
      const onLeave = people.filter((p) => !checkedIn.has(p.id) && leave.isOnLeave(p.id, today))
      return {
        date: today,
        total: people.length,
        present: todays.length,
        late: todays.filter((r) => r.checkInStatus === 'late').length,
        onLeave: onLeave.length, // approved leave today, not checked in
        notCheckedIn: people.length - todays.length - onLeave.length,
        absent: 0, // provisional: the definition of absent is open (Q-ATT-02)
        incomplete,
      }
    },
  }
}

export type AttendanceStore = ReturnType<typeof createAttendanceStore>

export const mockAttendanceStore = createAttendanceStore()

// Attendance reminders reach people through the notification backend (P6-T07).
mockNotificationStore.setReminderSource((employeeId) =>
  mockAttendanceStore.remindersFor(employeeId),
)
