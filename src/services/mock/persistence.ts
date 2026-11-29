// Mock-mode persistence (D-098): the in-memory mock backend is saved to localStorage so changes
// survive a reload and show on every screen, like a real database would. Only FICTIONAL mock data
// is stored here, never tokens (D-079). Saved when the page is hidden or closed; "Reset demo data"
// clears it. Not used in HTTP mode or under Vitest.
import { mockAttendanceStore } from './attendance-store'
import { mockAuditStore } from './audit-store'
import { mockHrStore } from './hr-store'
import { mockImportStore } from './import-store'
import { mockLeaveStore } from './leave-store'
import { mockNotificationStore } from './notification-store'
import { mockSettingsStore } from './settings-store'

export const MOCK_DB_KEY = 'formbaxhr.mock-db'
export const MOCK_SESSION_KEY = 'formbaxhr.mock-session'
/** Bump when a store's snapshot shape changes; older saves are discarded and the seed is used. */
const VERSION = 3

type Snapshot = {
  version: number
  savedOn: string
  hr: ReturnType<typeof mockHrStore.snapshot>
  settings: ReturnType<typeof mockSettingsStore.snapshot>
  notifications: ReturnType<typeof mockNotificationStore.snapshot>
  leave: ReturnType<typeof mockLeaveStore.snapshot>
  attendance: ReturnType<typeof mockAttendanceStore.snapshot>
  imports: ReturnType<typeof mockImportStore.snapshot>
  audit: ReturnType<typeof mockAuditStore.snapshot>
}

function takeSnapshot(): Snapshot {
  return {
    version: VERSION,
    savedOn: new Date().toISOString(),
    hr: mockHrStore.snapshot(),
    settings: mockSettingsStore.snapshot(),
    notifications: mockNotificationStore.snapshot(),
    leave: mockLeaveStore.snapshot(),
    attendance: mockAttendanceStore.snapshot(),
    imports: mockImportStore.snapshot(),
    audit: mockAuditStore.snapshot(),
  }
}

function isSnapshot(value: unknown): value is Snapshot {
  return (
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    value.version === VERSION &&
    ['hr', 'settings', 'notifications', 'leave', 'attendance', 'imports', 'audit'].every(
      (key) => key in value,
    )
  )
}

export function saveMockData(storage: Storage = localStorage): void {
  try {
    storage.setItem(MOCK_DB_KEY, JSON.stringify(takeSnapshot()))
  } catch {
    // Quota or privacy mode: mock data simply stays in memory for this page.
  }
}

/** Restores a saved snapshot. Returns false (and keeps the seed) when none or an outdated one. */
export function loadMockData(storage: Storage = localStorage): boolean {
  let parsed: unknown
  try {
    parsed = JSON.parse(storage.getItem(MOCK_DB_KEY) ?? 'null')
  } catch {
    parsed = null
  }
  if (!isSnapshot(parsed)) return false
  try {
    mockHrStore.restore(parsed.hr)
    mockSettingsStore.restore(parsed.settings)
    mockNotificationStore.restore(parsed.notifications)
    mockLeaveStore.restore(parsed.leave)
    mockAttendanceStore.restore(parsed.attendance)
    mockImportStore.restore(parsed.imports)
    mockAuditStore.restore(parsed.audit)
    return true
  } catch {
    clearMockData(storage)
    resetAllStores()
    return false
  }
}

function resetAllStores() {
  mockHrStore.reset()
  mockSettingsStore.reset()
  mockImportStore.reset()
  mockNotificationStore.reset() // before the leave store: its seed emits notifications
  mockLeaveStore.reset()
  mockAttendanceStore.reset()
  mockAuditStore.reset()
}

export function clearMockData(storage: Storage = localStorage): void {
  storage.removeItem(MOCK_DB_KEY)
  storage.removeItem(MOCK_SESSION_KEY)
}

let suspended = false

/** Browser wiring: restore once, then save whenever the page is hidden or unloaded. */
export function startMockPersistence(target: Window = window): void {
  loadMockData(target.localStorage)
  const save = () => {
    if (!suspended) saveMockData(target.localStorage)
  }
  target.addEventListener('pagehide', save)
  target.document.addEventListener('visibilitychange', () => {
    if (target.document.visibilityState === 'hidden') save()
  })
}

/** "Reset demo data": forget saved changes and the session; the reload starts from the seed. */
export function resetMockData(target: Window = window): void {
  suspended = true // the reload's pagehide must not save the old state again
  clearMockData(target.localStorage)
  target.location.assign('/login')
}

/** The mock equivalent of the httpOnly refresh cookie: only the signed-in demo email. */
export function localMockSession(storage: Storage = localStorage) {
  return {
    load: (): string | null => storage.getItem(MOCK_SESSION_KEY),
    save(email: string | null) {
      if (email) storage.setItem(MOCK_SESSION_KEY, email)
      else storage.removeItem(MOCK_SESSION_KEY)
    },
  }
}
