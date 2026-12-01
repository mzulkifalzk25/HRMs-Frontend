// @vitest-environment node
// The app registry always builds the Django HTTP services (D-105). `src/test/setup.ts` replaces
// the exported `services` with the in-memory fake for other tests; `createServices` stays real.
import { describe, expect, it, vi } from 'vitest'
import { createHttpClient, type HttpClient } from '@/services/api'
import { healthStatusSchema } from '@/services/health/health.service'
import { createServices } from './registry'

function fakeClient(body: unknown): HttpClient & { getMock: ReturnType<typeof vi.fn> } {
  const fetchMock = vi.fn(
    async () =>
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
  )
  const client = createHttpClient({
    baseUrl: 'http://localhost:8000/api/v1',
    fetch: fetchMock as typeof fetch,
  })
  return Object.assign(client, { getMock: fetchMock })
}

describe('createServices', () => {
  it('builds HTTP services that call the Django API', async () => {
    const client = fakeClient({
      message: 'OK',
      data: { status: 'ok', checked_at: '2026-11-25T09:15:00+05:00' },
    })
    const services = createServices(client)
    const status = await services.health.getStatus()
    expect(status).toEqual({ status: 'ok', source: 'api', checkedAt: '2026-11-25T09:15:00+05:00' })
    expect(healthStatusSchema.safeParse(status).success).toBe(true)
    expect(String(client.getMock.mock.calls[0]?.[0])).toBe('http://localhost:8000/api/v1/health/')
  })

  it('rejects a response that breaks the contract', async () => {
    const services = createServices(fakeClient({ status: 'ok', checked_at: '2026-11-25 09:15' }))
    await expect(services.health.getStatus()).rejects.toMatchObject({ code: 'invalid_response' })
  })

  it('provides every service the screens use', () => {
    const services = createServices(fakeClient({}))
    expect(Object.keys(services).sort()).toEqual(
      [
        'announcements',
        'approvals',
        'attendance',
        'audit',
        'auth',
        'dashboard',
        'employees',
        'health',
        'imports',
        'leave',
        'notifications',
        'organization',
        'reports',
        'settings',
      ].sort(),
    )
  })
})
