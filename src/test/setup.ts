// Vitest setup: DOM matchers (toBeInTheDocument, toHaveAccessibleName, ...) and
// DOM cleanup between tests (needed because Vitest globals are not enabled).
import '@testing-library/jest-dom/vitest'
import { onlineManager } from '@tanstack/react-query'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { clearAccessToken } from '@/services/auth/access-token'
import { mockAttendanceStore } from '@/test/fake-backend/attendance-store'
import { mockAuditStore } from '@/test/fake-backend/audit-store'
import { mockHrStore } from '@/test/fake-backend/hr-store'
import { mockImportStore } from '@/test/fake-backend/import-store'
import { mockLeaveStore } from '@/test/fake-backend/leave-store'
import { mockNotificationStore } from '@/test/fake-backend/notification-store'
import { mockSettingsStore } from '@/test/fake-backend/settings-store'
import { setMockViewer } from '@/test/fake-backend/mock-session'

// The app always calls the Django API; tests use the in-memory fake backend instead (D-105).
// `createServices` stays real so the registry's own test can check the HTTP wiring.
vi.mock('@/services/registry', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/services/registry')>()
  const fake = await import('@/test/fake-services')
  return { ...real, services: fake.services }
})

// jsdom lacks ResizeObserver, which Radix popper-based components (tooltip, dropdown) use
// for positioning. Real browsers have it; a no-op stub is enough for behaviour tests.
if (typeof globalThis.window !== 'undefined' && !('ResizeObserver' in globalThis)) {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver = ResizeObserverStub
}

afterEach(() => {
  cleanup()
  clearAccessToken() // never let one test's session leak into the next
  setMockViewer(null)
  mockHrStore.reset()
  mockSettingsStore.reset()
  mockImportStore.reset()
  mockNotificationStore.reset() // before the leave store: its seed emits notifications
  mockLeaveStore.reset()
  mockAttendanceStore.reset()
  mockAuditStore.reset() // clears entries written during the test
  onlineManager.setOnline(true) // an 'offline' event in one test would pause every later query
})
