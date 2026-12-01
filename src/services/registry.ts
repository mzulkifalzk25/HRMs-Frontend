// Service registry (P1-T11, D-026): the one place that builds the service implementations.
// The app always talks to the Django API (D-105: mock mode removed). Screens and hooks import
// `services` from here; tests replace this module with an in-memory fake (src/test/setup.ts).
import { createHttpAttendanceService } from '@/features/attendance/api/attendance.http'
import type { AttendanceService } from '@/features/attendance/api/attendance.service'
import { createHttpAuthService } from '@/features/authentication/api/auth.http'
import type { AuthService } from '@/features/authentication/api/auth.service'
import { createHttpDashboardService } from '@/features/dashboard/api/dashboard.http'
import type { DashboardService } from '@/features/dashboard/api/dashboard.service'
import { createHttpEmployeeService } from '@/features/employees/api/employee.http'
import type { EmployeeService } from '@/features/employees/api/employee.service'
import { createHttpOrganizationService } from '@/features/organization/api/organization.http'
import type { OrganizationService } from '@/features/organization/api/organization.service'
import { createHttpApprovalService, createHttpLeaveService } from '@/features/leave/api/leave.http'
import type { ApprovalService, LeaveService } from '@/features/leave/api/leave.service'
import {
  createHttpAnnouncementService,
  createHttpNotificationService,
} from '@/features/notifications/api/notification.http'
import type {
  AnnouncementService,
  NotificationService,
} from '@/features/notifications/api/notification.service'
import { createHttpImportService } from '@/features/imports/api/import.http'
import type { ImportService } from '@/features/imports/api/import.service'
import { createHttpAuditService } from '@/features/audit/api/audit.http'
import type { AuditService } from '@/features/audit/api/audit.service'
import { createHttpReportService } from '@/features/reports/api/report.http'
import type { ReportService } from '@/features/reports/api/report.service'
import { createHttpSettingsService } from '@/features/settings/api/settings.http'
import type { SettingsService } from '@/features/settings/api/settings.service'
import { apiClient, type HttpClient } from '@/services/api'
import { createHttpHealthService } from '@/services/health/health.http'
import type { HealthService } from '@/services/health/health.service'

export type Services = {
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

export function createServices(client: HttpClient): Services {
  return {
    health: createHttpHealthService(client),
    auth: createHttpAuthService(client),
    dashboard: createHttpDashboardService(client),
    employees: createHttpEmployeeService(client),
    organization: createHttpOrganizationService(client),
    attendance: createHttpAttendanceService(client),
    leave: createHttpLeaveService(client),
    approvals: createHttpApprovalService(client),
    notifications: createHttpNotificationService(client),
    announcements: createHttpAnnouncementService(client),
    imports: createHttpImportService(client),
    settings: createHttpSettingsService(client),
    audit: createHttpAuditService(client),
    reports: createHttpReportService(client),
  }
}

export const services: Services = createServices(apiClient)
