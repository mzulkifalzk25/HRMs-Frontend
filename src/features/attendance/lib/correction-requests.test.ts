import { describe, expect, it } from 'vitest'
import {
  canDecideCorrection,
  correctionDeciderIds,
  isRequestableDate,
  type CorrectionPerson,
} from './correction-requests'

const people: CorrectionPerson[] = [
  { id: 'hr1', role: 'hr_admin', status: 'active', managerIds: [] },
  { id: 'hr2', role: 'hr_admin', status: 'active', managerIds: [] },
  { id: 'hr3', role: 'hr_admin', status: 'inactive', managerIds: [] },
  { id: 'm1', role: 'manager', status: 'active', managerIds: [] },
  { id: 'm2', role: 'manager', status: 'inactive', managerIds: [] },
  { id: 'e1', role: 'employee', status: 'active', managerIds: ['m1', 'm2'] },
  { id: 'e2', role: 'employee', status: 'active', managerIds: [] },
  { id: 'e3', role: 'employee', status: 'active', managerIds: ['m2'] },
]

describe('correctionDeciderIds', () => {
  it('routes to active managers only', () => {
    expect(correctionDeciderIds('e1', people)).toEqual(['m1'])
  })
  it('routes to active HR when there is no (active) manager', () => {
    expect(correctionDeciderIds('e2', people)).toEqual(['hr1', 'hr2'])
    expect(correctionDeciderIds('e3', people)).toEqual(['hr1', 'hr2'])
  })
  it('never routes an HR request to the requester', () => {
    expect(correctionDeciderIds('hr1', people)).toEqual(['hr2'])
  })
  it('returns nobody for unknown people', () => {
    expect(correctionDeciderIds('nobody', people)).toEqual([])
  })
})

describe('canDecideCorrection', () => {
  const request = { employeeId: 'e1', deciderIds: ['m1'], status: 'pending' }
  it('allows the decider and any HR administrator', () => {
    expect(canDecideCorrection({ id: 'm1', role: 'manager' }, request)).toBe(true)
    expect(canDecideCorrection({ id: 'hr2', role: 'hr_admin' }, request)).toBe(true)
  })
  it('refuses other people, the requester and decided requests', () => {
    expect(canDecideCorrection({ id: 'm9', role: 'manager' }, request)).toBe(false)
    expect(canDecideCorrection({ id: 'e1', role: 'employee' }, request)).toBe(false)
    expect(
      canDecideCorrection({ id: 'hr1', role: 'hr_admin' }, { ...request, employeeId: 'hr1' }),
    ).toBe(false)
    expect(
      canDecideCorrection({ id: 'm1', role: 'manager' }, { ...request, status: 'approved' }),
    ).toBe(false)
  })
})

describe('isRequestableDate', () => {
  it('accepts today and earlier days, not future days', () => {
    expect(isRequestableDate('2026-11-25', '2026-11-25')).toBe(true)
    expect(isRequestableDate('2026-11-01', '2026-11-25')).toBe(true)
    expect(isRequestableDate('2026-11-26', '2026-11-25')).toBe(false)
  })
})
