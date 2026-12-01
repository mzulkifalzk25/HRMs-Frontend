// Employee contracts and form schema (P3-T01). Required fields and personal-data scope are
// provisional until Q-ORG-01 is answered (see lib/employee-policy.ts).
import { z } from 'zod'
import { ROLES } from '@/features/authentication/types'
import { dateKeySchema } from '@/types/hr'

/** Account lifecycle: HR creates the employee (invitation sent), they activate, HR may deactivate. */
export const EMPLOYEE_STATUSES = ['invited', 'active', 'inactive'] as const
export const employeeStatusSchema = z.enum(EMPLOYEE_STATUSES)
export type EmployeeStatus = z.infer<typeof employeeStatusSchema>

export const EMPLOYEE_STATUS_LABELS: Record<EmployeeStatus, string> = {
  invited: 'Invitation sent',
  active: 'Active',
  inactive: 'Inactive',
}

/** The login account (D-103): `none` = a record only (e.g. after an HR sheet import),
 * `invited` = credentials emailed, own password not chosen yet, `active` = own password set. */
export const ACCOUNT_STATES = ['none', 'invited', 'active'] as const
export const accountStateSchema = z.enum(ACCOUNT_STATES)
export type AccountState = z.infer<typeof accountStateSchema>

export const ACCOUNT_LABELS: Record<AccountState, string> = {
  none: 'No account',
  invited: 'Credentials sent',
  active: 'Signed in',
}

export const employeeSchema = z.object({
  id: z.string(),
  employeeCode: z.string().nullable(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.email(),
  phone: z.string().nullable(),
  role: z.enum(ROLES),
  departmentId: z.string().nullable(),
  designationId: z.string().nullable(),
  joiningDate: dateKeySchema,
  status: employeeStatusSchema,
  managerIds: z.array(z.string()),
  teamIds: z.array(z.string()),
  projectIds: z.array(z.string()),
  deactivationReason: z.string().nullable(),
  account: accountStateSchema,
})
export type Employee = z.infer<typeof employeeSchema>

/** Directory row: names resolved by the backend so the list needs one request. */
export const employeeListItemSchema = z.object({
  id: z.string(),
  employeeCode: z.string().nullable(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.email(),
  role: z.enum(ROLES),
  status: employeeStatusSchema,
  departmentName: z.string().nullable(),
  designationTitle: z.string().nullable(),
  managerNames: z.array(z.string()),
  joiningDate: dateKeySchema,
  account: accountStateSchema,
})
export type EmployeeListItem = z.infer<typeof employeeListItemSchema>

export const EMPLOYEE_SORT_FIELDS = ['last_name', 'joining_date', 'employee_code'] as const
export type EmployeeSortField = (typeof EMPLOYEE_SORT_FIELDS)[number]

export type EmployeeListQuery = {
  page: number
  pageSize: number
  search?: string
  departmentId?: string
  teamId?: string
  role?: (typeof ROLES)[number]
  status?: EmployeeStatus
  /** Direct reports of this manager. */
  managerId?: string
  /** Login account state (HR, D-103). */
  account?: AccountState
  /** DRF ordering, e.g. `last_name` or `-joining_date`. */
  ordering?: string
}

export const PAGE_SIZES = [10, 25, 50] as const
export const DEFAULT_PAGE_SIZE = 25

// --- Form ------------------------------------------------------------------------------------

const personName = (label: string) =>
  z.string().trim().min(1, `Enter the ${label}.`).max(50, `The ${label} is too long.`)

export const employeeFormSchema = z.object({
  firstName: personName('first name'),
  lastName: personName('last name'),
  email: z
    .string()
    .trim()
    .min(1, 'Enter the work email address.')
    .pipe(z.email('Enter a valid email address.'))
    .transform((value) => value.toLowerCase()),
  phone: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || /^\+?[0-9][0-9 -]{6,18}$/.test(value),
      'Enter a valid phone number.',
    )
    .transform((value) => (value === '' ? null : value)),
  role: z.enum(ROLES, { error: 'Choose a role.' }),
  departmentId: z.string().min(1, 'Choose a department.'),
  designationId: z.string().min(1, 'Choose a designation.'),
  joiningDate: z
    .string()
    .min(1, 'Enter the joining date.')
    .pipe(z.iso.date({ error: 'Enter a valid date (YYYY-MM-DD).' })),
  managerIds: z.array(z.string()),
  teamIds: z.array(z.string()),
  projectIds: z.array(z.string()),
})
export type EmployeeFormValues = z.input<typeof employeeFormSchema>
export type EmployeeInput = z.output<typeof employeeFormSchema>

export const EMPTY_EMPLOYEE_FORM: EmployeeFormValues = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  role: 'employee',
  departmentId: '',
  designationId: '',
  joiningDate: '',
  managerIds: [],
  teamIds: [],
  projectIds: [],
}

export function employeeToFormValues(employee: Employee): EmployeeFormValues {
  return {
    firstName: employee.firstName,
    lastName: employee.lastName,
    email: employee.email,
    phone: employee.phone ?? '',
    role: employee.role,
    departmentId: employee.departmentId ?? '',
    designationId: employee.designationId ?? '',
    joiningDate: employee.joiningDate,
    managerIds: employee.managerIds,
    teamIds: employee.teamIds,
    projectIds: employee.projectIds,
  }
}

export type EmployeePatch = Partial<EmployeeInput>

// HR employee-record sheet import (`POST employees/import/`, D-104) ---------------------------

export const recordImportRowSchema = z.object({
  row: z.number().int(),
  action: z.enum(['create', 'skip', 'error']),
  key: z.string(),
  messages: z.array(z.string()),
})
export type RecordImportRow = z.infer<typeof recordImportRowSchema>

export const recordImportResultSchema = z.object({
  dryRun: z.boolean(),
  summary: z.object({
    create: z.number().int().nonnegative(),
    skip: z.number().int().nonnegative(),
    error: z.number().int().nonnegative(),
    designationsCreated: z.number().int().nonnegative(),
  }),
  rows: z.array(recordImportRowSchema),
})
export type RecordImportResult = z.infer<typeof recordImportResultSchema>

export type RecordImportInput = {
  file: File
  /** Preview only: nothing is created. */
  dryRun: boolean
  /** Department for rows without one (the sheet usually has no department column). */
  departmentId?: string | null
}

/** One click: accounts for the chosen people, or for everyone without one (D-103). */
export type CreateAccountsInput =
  { employeeIds: string[]; resend?: boolean } | { allWithoutAccount: true; resend?: boolean }

export const createAccountsResultSchema = z.object({
  invited: z.array(z.string()),
  skipped: z.array(z.object({ employeeId: z.string(), reason: z.string() })),
})
export type CreateAccountsResult = z.infer<typeof createAccountsResultSchema>
