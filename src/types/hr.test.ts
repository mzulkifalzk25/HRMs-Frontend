import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { camelizeKeys } from '@/services/api'
import { leaveTypeMapSchema } from './hr'

describe('leaveTypeMapSchema (backend API_CHANGES S.2)', () => {
  const schema = leaveTypeMapSchema(z.number().int())
  const allocation = { medical_sick: 7, casual: 8, annual: 7 }

  it('accepts the map as the API sends it and after the keys were camelized', () => {
    expect(schema.parse(allocation)).toEqual(allocation)
    expect(camelizeKeys(allocation)).toEqual({ medicalSick: 7, casual: 8, annual: 7 })
    expect(schema.parse(camelizeKeys(allocation))).toEqual(allocation)
  })

  it('still rejects unknown leave types and wrong values', () => {
    expect(schema.safeParse({ ...allocation, sabbatical: 1 }).success).toBe(false)
    expect(schema.safeParse({ ...allocation, casual: 'eight' }).success).toBe(false)
  })
})
