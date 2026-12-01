import { describe, expect, it } from 'vitest'
import { employeesToCsv } from './employee-export'

describe('employeesToCsv', () => {
  it('exports directory columns and neutralizes formula injection', () => {
    const csv = employeesToCsv([
      {
        id: 'e1',
        employeeCode: 'FBX-1001',
        firstName: '=HYPERLINK("x")',
        lastName: 'Demo',
        email: 'test@formbaxhr.test',
        role: 'team_lead',
        status: 'active',
        departmentName: 'Engineering',
        designationTitle: null,
        managerNames: ['A Demo', 'B Demo'],
        joiningDate: '2024-02-05',
        account: 'active',
      },
    ])
    const [header, row] = csv.replace(/^﻿/, '').split('\r\n')
    expect(header).toBe(
      'Employee ID,First name,Last name,Email,Role,Department,Designation,Managers,Joined,Status',
    )
    expect(row).toContain(`"'=HYPERLINK(""x"")"`)
    expect(row).toContain('Team Lead')
    expect(row).toContain('A Demo; B Demo')
    expect(row).toMatch(/Active$/)
  })
})
