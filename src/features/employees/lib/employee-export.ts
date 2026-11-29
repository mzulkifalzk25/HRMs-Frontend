// CSV export of the directory (D-087 format: RFC 4180, BOM, formula injection neutralized by toCsv).
// Only directory fields are exported: no salary or sensitive identifiers exist (D-053, D-084).
import { ROLE_LABELS } from '@/features/authentication/types'
import { toCsv } from '@/lib/csv'
import { formatDateKey } from '@/lib/datetime'
import { EMPLOYEE_STATUS_LABELS, type EmployeeListItem } from '../schemas/employee.schema'

export function employeesToCsv(rows: readonly EmployeeListItem[]): string {
  return toCsv(
    [
      'Employee ID',
      'First name',
      'Last name',
      'Email',
      'Role',
      'Department',
      'Designation',
      'Managers',
      'Joined',
      'Status',
    ],
    rows.map((e) => [
      e.employeeCode ?? '',
      e.firstName,
      e.lastName,
      e.email,
      ROLE_LABELS[e.role],
      e.departmentName ?? '',
      e.designationTitle ?? '',
      e.managerNames.join('; '),
      formatDateKey(e.joiningDate),
      EMPLOYEE_STATUS_LABELS[e.status],
    ]),
  )
}
