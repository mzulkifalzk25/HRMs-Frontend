import { afterEach, describe, expect, it } from 'vitest'
import { createMockAuthService, MOCK_PASSWORD } from '@/features/authentication/api/auth.mock'
import { mockHrStore } from './hr-store'
import { mockSettingsStore } from './settings-store'
import { setMockViewer } from './mock-session'
import {
  clearMockData,
  loadMockData,
  localMockSession,
  MOCK_DB_KEY,
  MOCK_SESSION_KEY,
  saveMockData,
} from './persistence'

afterEach(() => localStorage.clear())

describe('mock persistence (D-098)', () => {
  it('restores saved changes after the stores were reseeded (a reload)', () => {
    setMockViewer({ id: 'u-hr-001', role: 'hr_admin' })
    mockSettingsStore.addHoliday({ date: '2030-03-23', name: 'Saved holiday' })
    const before = mockHrStore.listEmployees({ page: 1, pageSize: 100 }).count

    saveMockData()
    mockSettingsStore.reset()
    mockHrStore.reset()
    expect(mockSettingsStore.peek().holidays.some((h) => h.name === 'Saved holiday')).toBe(false)

    expect(loadMockData()).toBe(true)
    expect(mockSettingsStore.peek().holidays.some((h) => h.name === 'Saved holiday')).toBe(true)
    expect(mockHrStore.listEmployees({ page: 1, pageSize: 100 }).count).toBe(before)
  })

  it('ignores missing, corrupt and outdated saves', () => {
    expect(loadMockData()).toBe(false)
    localStorage.setItem(MOCK_DB_KEY, '{not json')
    expect(loadMockData()).toBe(false)
    localStorage.setItem(MOCK_DB_KEY, JSON.stringify({ version: 0 }))
    expect(loadMockData()).toBe(false)
  })

  it('clears both the data and the demo session', () => {
    saveMockData()
    localStorage.setItem(MOCK_SESSION_KEY, 'employee@formbaxhr.test')
    clearMockData()
    expect(localStorage.getItem(MOCK_DB_KEY)).toBeNull()
    expect(localStorage.getItem(MOCK_SESSION_KEY)).toBeNull()
  })

  it('keeps the demo session across a reload and forgets it on logout', async () => {
    const first = createMockAuthService({ latencyMs: 0, session: localMockSession() })
    await first.login({ email: 'manager@formbaxhr.test', password: MOCK_PASSWORD })

    const afterReload = createMockAuthService({ latencyMs: 0, session: localMockSession() })
    const restored = await afterReload.restoreSession()
    expect(restored?.user.role).toBe('manager')

    await afterReload.logout()
    const later = createMockAuthService({ latencyMs: 0, session: localMockSession() })
    expect(await later.restoreSession()).toBeNull()
  })
})
