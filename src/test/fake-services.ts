// Test-only service registry (D-105): the in-memory fake backend in `src/test/fake-backend/`
// behind the same service interfaces as the Django HTTP services. `src/test/setup.ts` puts it in
// place of `@/services/registry` for every test. Never imported by application code, never
// bundled, and no fake data reaches the app.
import type { Services } from '@/services/registry'
import { createMockAttendanceService } from './fake-backend/attendance.mock'
import { createMockAuditService } from './fake-backend/audit.mock'
import { createMockAuthService } from './fake-backend/auth.mock'
import { createMockDashboardService } from './fake-backend/dashboard.mock'
import { createMockEmployeeService } from './fake-backend/employee.mock'
import { createMockHealthService } from './fake-backend/health.mock'
import { createMockImportService } from './fake-backend/import.mock'
import { createMockApprovalService, createMockLeaveService } from './fake-backend/leave.mock'
import {
  createMockAnnouncementService,
  createMockNotificationService,
} from './fake-backend/notification.mock'
import { createMockOrganizationService } from './fake-backend/organization.mock'
import { createMockReportService } from './fake-backend/report.mock'
import { createMockSettingsService } from './fake-backend/settings.mock'

export function createFakeServices(options: { latencyMs?: number } = {}): Services {
  const latencyMs = options.latencyMs ?? 0
  return {
    health: createMockHealthService({ latencyMs }),
    auth: createMockAuthService({ latencyMs }),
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

export const services: Services = createFakeServices()
