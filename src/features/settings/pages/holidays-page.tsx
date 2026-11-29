// Holiday calendar for everyone (read-only). HR maintains the list in Settings (D-097); holidays
// are not counted as leave days (D-088). They have no other effect yet (Q-ATT-05 open).
import { CalendarHeart } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/feedback/empty-state'
import { ErrorState } from '@/components/feedback/error-state'
import { ListSkeleton } from '@/components/feedback/loading-skeletons'
import { PageHeader } from '@/components/shared/page-header'
import { SectionCard } from '@/components/shared/section-card'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { useCurrentUser } from '@/features/authentication'
import { appDateKey, formatDateKey } from '@/lib/datetime'
import { userMessage } from '@/services/api'
import { useSettings } from '../api/use-settings'
import type { Holiday } from '../schemas/settings.schema'

const weekday = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })

export function HolidaysPage() {
  const user = useCurrentUser()
  const settings = useSettings()
  const [today] = useState(() => appDateKey(new Date()))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Holidays"
        description="Company holidays. They are not counted as leave days when you apply for leave."
        actions={
          user.role === 'hr_admin' ? (
            <Button variant="outline" asChild>
              <Link to="/settings">Manage holidays</Link>
            </Button>
          ) : null
        }
      />
      {settings.isPending ? (
        <ListSkeleton rows={6} />
      ) : settings.isError ? (
        <ErrorState
          title="Could not load holidays"
          message={userMessage(settings.error)}
          onRetry={() => void settings.refetch()}
        />
      ) : settings.data.holidays.length === 0 ? (
        <EmptyState
          icon={CalendarHeart}
          title="No holidays yet"
          description="HR has not added any company holidays."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <HolidayList
            title="Upcoming"
            holidays={settings.data.holidays.filter((h) => h.date >= today)}
            today={today}
            empty="No more holidays are planned."
          />
          <HolidayList
            title="Past"
            holidays={settings.data.holidays.filter((h) => h.date < today).reverse()}
            today={today}
            empty="No past holidays this period."
          />
        </div>
      )}
    </div>
  )
}

function HolidayList({
  title,
  holidays,
  today,
  empty,
}: {
  title: string
  holidays: Holiday[]
  today: string
  empty: string
}) {
  return (
    <SectionCard title={title} description={`${holidays.length} holidays`} contentClassName="p-0">
      {holidays.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul aria-label={`${title} holidays`} className="divide-y">
          {holidays.map((h) => (
            <li key={h.id} className="flex items-center gap-4 px-4 py-3">
              <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <span className="text-[0.65rem] font-semibold uppercase">
                  {new Date(`${h.date}T12:00:00Z`).toLocaleDateString('en-GB', {
                    month: 'short',
                    timeZone: 'UTC',
                  })}
                </span>
                <span className="text-lg leading-none font-semibold">{h.date.slice(8)}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{h.name}</p>
                <p className="text-sm text-muted-foreground">
                  {weekday(h.date)}, {formatDateKey(h.date)}
                </p>
              </div>
              {h.date === today ? <StatusBadge tone="success">Today</StatusBadge> : null}
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}
