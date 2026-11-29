// Service registry (P1-T11, D-026): the ONLY place that chooses mock or HTTP implementations.
// Screens and hooks import `services` from here and never import `*.mock` files (enforced by lint).
// Switching VITE_USE_MOCK_API changes the implementations without touching UI code.
import { createHttpAttendanceService } from '@/features/attendance/api/attendance.http'
import { createMockAttendanceService } from '@/features/attendance/api/attendance.mock'
import type { AttendanceService } from '@/features/attendance/api/attendance.service'
import { createHttpAuthService } from '@/features/authentication/api/auth.http'
import {
  createMockAuthService,
  MOCK_ACCOUNTS,
  MOCK_INVITED_EMAIL,
  MOCK_PASSWORD,
  MOCK_TOKENS,
} from '@/features/authentication/api/auth.mock'
import type { AuthService } from '@/features/authentication/api/auth.service'
import type { Role } from '@/features/authentication/types'
import { createHttpDashboardService } from '@/features/dashboard/api/dashboard.http'
import { createMockDashboardService } from '@/features/dashboard/api/dashboard.mock'
import type { DashboardService } from '@/features/dashboard/api/dashboard.service'
import { createHttpEmployeeService } from '@/features/employees/api/employee.http'
import { createMockEmployeeService } from '@/features/employees/api/employee.mock'
import type { EmployeeService } from '@/features/employees/api/employee.service'
import { createHttpOrganizationService } from '@/features/organization/api/organization.http'
import { createMockOrganizationService } from '@/features/organization/api/organization.mock'
import type { OrganizationService } from '@/features/organization/api/organization.service'
import { createHttpApprovalService, createHttpLeaveService } from '@/features/leave/api/leave.http'
import { createMockApprovalService, createMockLeaveService } from '@/features/leave/api/leave.mock'
import type { ApprovalService, LeaveService } from '@/features/leave/api/leave.service'
import {
  createHttpAnnouncementService,
  createHttpNotificationService,
} from '@/features/notifications/api/notification.http'
import {
  createMockAnnouncementService,
  createMockNotificationService,
} from '@/features/notifications/api/notification.mock'
import type {
  AnnouncementService,
  NotificationService,
} from '@/features/notifications/api/notification.service'
import { createHttpImportService } from '@/features/imports/api/import.http'
import { createMockImportService } from '@/features/imports/api/import.mock'
import type { ImportService } from '@/features/imports/api/import.service'
import { createHttpAuditService } from '@/features/audit/api/audit.http'
import { createMockAuditService } from '@/features/audit/api/audit.mock'
import type { AuditService } from '@/features/audit/api/audit.service'
import { createHttpReportService } from '@/features/reports/api/report.http'
import { createMockReportService } from '@/features/reports/api/report.mock'
import type { ReportService } from '@/features/reports/api/report.service'
import { createHttpSettingsService } from '@/features/settings/api/settings.http'
import { createMockSettingsService } from '@/features/settings/api/settings.mock'
import type { SettingsService } from '@/features/settings/api/settings.service'
import { env } from '@/lib/env'
import { apiClient, type HttpClient } from '@/services/api'
import { createHttpHealthService } from '@/services/health/health.http'
import { createMockHealthService } from '@/services/health/health.mock'
import type { HealthService } from '@/services/health/health.service'
import { localMockSession, resetMockData, startMockPersistence } from '@/services/mock/persistence'

export type ServiceMode = 'mock' | 'http'

/** Demo data the UI may show in mock mode only (login hints, test links). Absent in HTTP mode. */
export type MockFixtures = {
  demoPassword: string
  demoAccounts: ReadonlyArray<{ email: string; name: string; role: Role }>
  resetLinks: { valid: string; expired: string }
  inviteLinks: { valid: string; expired: string; used: string }
  invitedEmail: string
}

/** Mock-mode only controls (D-098). Absent in HTTP mode. */
export type MockControls = {
  /** Forget every saved mock change and the demo session, then reload from the seed data. */
  resetData(): void
}

export type Services = {
  /** Which implementation set is active; the UI shows a "Mock data" badge for `mock`. */
  mode: ServiceMode
  mockFixtures: MockFixtures | null
  mockControls: MockControls | null
  health: HealthService
  auth: AuthService
  dashboard: DashboardService
  employees: EmployeeService
  organization: OrganizationService
  attendance: AttendanceService
  leave: LeaveService
  approvals: ApprovalService
  notifications: NotificationService
  announcements: AnnouncementService
  imports: ImportService
  settings: SettingsService
  audit: AuditService
  reports: ReportService
}

export function createServices(options: {
  useMockApi: boolean
  client: HttpClient
  mockLatencyMs?: number
  /** Browser only: keep mock data and the demo session in localStorage (D-098). */
  persistMock?: boolean
}): Services {
  if (options.useMockApi) {
    const latencyMs = options.mockLatencyMs
    if (options.persistMock) startMockPersistence()
    return {
      mode: 'mock',
      mockFixtures: {
        demoPassword: MOCK_PASSWORD,
        demoAccounts: MOCK_ACCOUNTS.map((account) => ({
          email: account.email,
          name: `${account.firstName} ${account.lastName}`,
          role: account.role,
        })),
        resetLinks: {
          valid: `/reset-password?token=${MOCK_TOKENS.resetValid}`,
          expired: `/reset-password?token=${MOCK_TOKENS.resetExpired}`,
        },
        inviteLinks: {
          valid: `/invite?token=${MOCK_TOKENS.inviteValid}`,
          expired: `/invite?token=${MOCK_TOKENS.inviteExpired}`,
          used: `/invite?token=${MOCK_TOKENS.inviteUsed}`,
        },
        invitedEmail: MOCK_INVITED_EMAIL,
      },
      mockControls: { resetData: () => resetMockData() },
      health: createMockHealthService({ latencyMs }),
      auth: createMockAuthService({
        latencyMs,
        session: options.persistMock ? localMockSession() : undefined,
      }),
      dashboard: createMockDashboardService({ latencyMs }),
      employees: createMockEmployeeService({ latencyMs }),
      organization: createMockOrganizationService({ latencyMs }),
      attendance: createMockAttendanceService({ latencyMs }),
      leave: createMockLeaveService({ latencyMs }),
      approvals: createMockApprovalService({ latencyMs }),
      notifications: createMockNotificationService({ latencyMs }),
      announcements: createMockAnnouncementService({ latencyMs }),
      imports: createMockImportService({ latencyMs }),
      settings: createMockSettingsService({ latencyMs }),
      audit: createMockAuditService({ latencyMs }),
      reports: createMockReportService({ latencyMs }),
    }
  }
  return {
    mode: 'http',
    mockFixtures: null,
    mockControls: null,
    health: createHttpHealthService(options.client),
    auth: createHttpAuthService(options.client),
    dashboard: createHttpDashboardService(options.client),
    employees: createHttpEmployeeService(options.client),
    organization: createHttpOrganizationService(options.client),
    attendance: createHttpAttendanceService(options.client),
    leave: createHttpLeaveService(options.client),
    approvals: createHttpApprovalService(options.client),
    notifications: createHttpNotificationService(options.client),
    announcements: createHttpAnnouncementService(options.client),
    imports: createHttpImportService(options.client),
    settings: createHttpSettingsService(options.client),
    audit: createHttpAuditService(options.client),
    reports: createHttpReportService(options.client),
  }
}

export const services: Services = createServices({
  useMockApi: env.useMockApi,
  client: apiClient,
  persistMock: import.meta.env.MODE !== 'test' && typeof window !== 'undefined',
})
