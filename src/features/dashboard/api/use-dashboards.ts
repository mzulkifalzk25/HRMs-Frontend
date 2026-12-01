// TanStack Query hooks for the role dashboards. Keys include the role so data never leaks between
// sessions; the cache is also cleared on login and logout. Dashboards poll every LIVE_REFRESH_MS
// and are invalidated after every successful mutation (app/providers/query-client.ts).
import { useQuery } from '@tanstack/react-query'
import { LIVE_REFRESH_MS } from '@/constants/app'
import { services } from '@/services/registry'
import type { DashboardService } from './dashboard.service'

/** Every dashboard query key starts with this; any successful mutation invalidates it. */
export const DASHBOARD_KEY = 'dashboard'
const key = (role: string) => [DASHBOARD_KEY, role] as const

export function useHrDashboard(service: DashboardService = services.dashboard) {
  return useQuery({
    queryKey: key('hr'),
    queryFn: ({ signal }) => service.getHrDashboard({ signal }),
    refetchInterval: LIVE_REFRESH_MS,
  })
}

export function useManagerDashboard(service: DashboardService = services.dashboard) {
  return useQuery({
    queryKey: key('manager'),
    queryFn: ({ signal }) => service.getManagerDashboard({ signal }),
    refetchInterval: LIVE_REFRESH_MS,
  })
}

export function useSeniorPmDashboard(service: DashboardService = services.dashboard) {
  return useQuery({
    queryKey: key('senior-pm'),
    queryFn: ({ signal }) => service.getSeniorPmDashboard({ signal }),
    refetchInterval: LIVE_REFRESH_MS,
  })
}

export function useAssociatePmDashboard(service: DashboardService = services.dashboard) {
  return useQuery({
    queryKey: key('associate-pm'),
    queryFn: ({ signal }) => service.getAssociatePmDashboard({ signal }),
    refetchInterval: LIVE_REFRESH_MS,
  })
}

export function useTeamLeadDashboard(service: DashboardService = services.dashboard) {
  return useQuery({
    queryKey: key('team-lead'),
    queryFn: ({ signal }) => service.getTeamLeadDashboard({ signal }),
    refetchInterval: LIVE_REFRESH_MS,
  })
}

export function useEmployeeDashboard(service: DashboardService = services.dashboard) {
  return useQuery({
    queryKey: key('employee'),
    queryFn: ({ signal }) => service.getEmployeeDashboard({ signal }),
    refetchInterval: LIVE_REFRESH_MS,
  })
}
