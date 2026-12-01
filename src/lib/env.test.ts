import { describe, expect, it } from 'vitest'
import { ENV_DEFAULTS, EnvError, parseEnv } from './env'

const dev = { isProduction: false }
const prod = { isProduction: true }

function parseError(source: Record<string, unknown>, options = dev): EnvError {
  try {
    parseEnv(source, options)
  } catch (error) {
    if (error instanceof EnvError) return error
    throw error
  }
  throw new Error('expected parseEnv to throw EnvError')
}

describe('parseEnv', () => {
  describe('valid values', () => {
    it('parses the documented example value', () => {
      expect(parseEnv({ VITE_API_BASE_URL: 'http://localhost:8000/api/v1' }, dev)).toEqual({
        apiBaseUrl: 'http://localhost:8000/api/v1',
        usedDefaults: [],
      })
    })

    it('accepts https in production', () => {
      const env = parseEnv({ VITE_API_BASE_URL: 'https://hr.example.test/api/v1' }, prod)
      expect(env.apiBaseUrl).toBe('https://hr.example.test/api/v1')
    })

    it('trims whitespace and removes trailing slashes from the base URL', () => {
      const env = parseEnv({ VITE_API_BASE_URL: '  http://localhost:8000/api/v1//  ' }, dev)
      expect(env.apiBaseUrl).toBe('http://localhost:8000/api/v1')
    })

    it('ignores the removed VITE_USE_MOCK_API setting (D-105)', () => {
      const env = parseEnv(
        { VITE_API_BASE_URL: 'http://localhost:8000/api/v1', VITE_USE_MOCK_API: 'true' },
        dev,
      )
      expect(env).toEqual({ apiBaseUrl: 'http://localhost:8000/api/v1', usedDefaults: [] })
    })
  })

  describe('missing values', () => {
    it('uses the documented default outside production and reports it', () => {
      expect(parseEnv({}, dev)).toEqual({
        apiBaseUrl: ENV_DEFAULTS.VITE_API_BASE_URL,
        usedDefaults: ['VITE_API_BASE_URL'],
      })
    })

    it('treats empty strings as missing', () => {
      expect(parseEnv({ VITE_API_BASE_URL: '   ' }, dev).usedDefaults).toEqual([
        'VITE_API_BASE_URL',
      ])
    })

    it('fails in production when the API URL is missing', () => {
      const error = parseError({}, prod)
      expect(error.issues).toEqual(['VITE_API_BASE_URL: is required in production builds'])
      expect(error.message).toContain('.env.example')
    })
  })

  describe('invalid values (fail in every mode)', () => {
    it.each(['not a url', 'localhost:8000/api', 'ftp://files.example.test', 'javascript:alert(1)'])(
      'rejects VITE_API_BASE_URL=%j',
      (value) => {
        const error = parseError({ VITE_API_BASE_URL: value }, prod)
        expect(error.issues).toEqual(['VITE_API_BASE_URL: must be an http(s) URL'])
      },
    )
  })
})
