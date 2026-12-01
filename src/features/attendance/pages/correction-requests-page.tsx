// Attendance correction requests (provisional D-099): "My requests" for everyone, "To review" for
// people who decide (managers, and HR for everyone). Buttons come from the backend's
// `allowedActions`; every decision is confirmed, a decline needs a reason.
import { ArrowRight, Check, Plus, X } from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/feedback/confirm-dialog'
import { EmptyState } from '@/components/feedback/empty-state'
import { ErrorState } from '@/components/feedback/error-state'
import { ListSkeleton } from '@/components/feedback/loading-skeletons'
import { NativeSelect } from '@/components/forms/native-select'
import { PageHeader } from '@/components/shared/page-header'
import { SectionCard } from '@/components/shared/section-card'
import { StatusBadge, type StatusTone } from '@/components/shared/status-badge'
import { PaginationBar } from '@/components/tables/pagination-bar'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCurrentUser } from '@/features/authentication'
import { appDateKey, formatAppDateTime, formatAppTime, formatDateKey } from '@/lib/datetime'
import { userMessage } from '@/services/api'
import {
  useCorrectionDecision,
  useCorrectionRequests,
  type CorrectionDecision,
} from '../api/use-attendance'
import {
  RequestCorrectionDialog,
  type CorrectionRequestTarget,
} from '../components/request-correction-dialog'
import {
  CORRECTION_REASON_MIN_LENGTH,
  CORRECTION_REQUEST_STATUS_LABELS,
  CORRECTION_REQUEST_STATUSES,
  type CorrectionRequest,
  type CorrectionRequestQuery,
  type CorrectionRequestStatus,
} from '../schemas/attendance.schema'

const STATUS_TONES: Record<CorrectionRequestStatus, StatusTone> = {
  pending: 'warning',
  approved: 'success',
  declined: 'danger',
  cancelled: 'neutral',
}

const t = (value: string | null) => (value ? formatAppTime(value, { seconds: true }) : 'none')

export function CorrectionRequestsPage() {
  const user = useCurrentUser()
  const [today] = useState(() => appDateKey(new Date()))
  const [target, setTarget] = useState<CorrectionRequestTarget>(null)
  const reviews = user.role !== 'employee'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance corrections"
        description="Ask for a missed or wrong check-in or check-out to be fixed. Your manager, or HR when you have no manager, decides."
        actions={
          <Button onClick={() => setTarget({})}>
            <Plus aria-hidden="true" />
            Request a correction
          </Button>
        }
      />
      {reviews ? (
        <Tabs defaultValue="to_review">
          <TabsList>
            <TabsTrigger value="to_review">To review</TabsTrigger>
            <TabsTrigger value="mine">My requests</TabsTrigger>
          </TabsList>
          <TabsContent value="to_review">
            <RequestList scope="to_review" />
          </TabsContent>
          <TabsContent value="mine">
            <RequestList scope="mine" />
          </TabsContent>
        </Tabs>
      ) : (
        <RequestList scope="mine" />
      )}
      <RequestCorrectionDialog target={target} today={today} onClose={() => setTarget(null)} />
    </div>
  )
}

function RequestList({ scope }: { scope: CorrectionRequestQuery['scope'] }) {
  const statusId = useId()
  const [status, setStatus] = useState<CorrectionRequestStatus | ''>(
    scope === 'to_review' ? 'pending' : '',
  )
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const query: CorrectionRequestQuery = { scope, page, pageSize, status: status || undefined }
  const list = useCorrectionRequests(query)
  const [pending, setPending] = useState<{
    request: CorrectionRequest
    action: CorrectionDecision['action']
  } | null>(null)
  const decide = useCorrectionDecision()

  async function confirm(note?: string) {
    if (!pending) return
    const { request, action } = pending
    const decision: CorrectionDecision =
      action === 'decline'
        ? { id: request.id, action, note: note ?? '' }
        : action === 'approve'
          ? { id: request.id, action, note }
          : { id: request.id, action }
    try {
      await decide.mutateAsync(decision)
      toast.success(
        action === 'approve'
          ? 'Request approved. The attendance record was updated.'
          : action === 'decline'
            ? 'Request declined.'
            : 'Request cancelled.',
      )
    } catch (error) {
      toast.error(userMessage(error))
    } finally {
      setPending(null)
    }
  }

  return (
    <SectionCard
      title={scope === 'mine' ? 'My requests' : 'Requests to review'}
      contentClassName="p-0"
    >
      <div className="flex flex-wrap items-end gap-3 border-b p-4">
        <div className="space-y-1.5">
          <Label htmlFor={statusId}>Status</Label>
          <NativeSelect
            id={statusId}
            value={status}
            placeholder="All statuses"
            options={CORRECTION_REQUEST_STATUSES.map((s) => ({
              value: s,
              label: CORRECTION_REQUEST_STATUS_LABELS[s],
            }))}
            onChange={(e) => {
              setStatus(e.target.value as CorrectionRequestStatus | '')
              setPage(1)
            }}
          />
        </div>
      </div>
      {list.isPending ? (
        <ListSkeleton rows={4} className="border-0" />
      ) : list.isError ? (
        <div className="p-4">
          <ErrorState
            title="Could not load correction requests"
            message={userMessage(list.error)}
            onRetry={() => void list.refetch()}
          />
        </div>
      ) : list.data.results.length === 0 ? (
        <div className="p-4">
          <EmptyState
            title={scope === 'mine' ? 'No correction requests' : 'Nothing to review'}
            description={
              scope === 'mine'
                ? 'Missed a check-in or check-out? Use "Request a correction".'
                : 'Correction requests from your team appear here.'
            }
          />
        </div>
      ) : (
        <>
          <ul
            aria-label={scope === 'mine' ? 'My requests' : 'Requests to review'}
            className="divide-y"
          >
            {list.data.results.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">
                      {scope === 'to_review' ? `${r.employeeName} · ` : ''}
                      {formatDateKey(r.date)}
                    </p>
                    <StatusBadge tone={STATUS_TONES[r.status]}>
                      {CORRECTION_REQUEST_STATUS_LABELS[r.status]}
                    </StatusBadge>
                  </div>
                  <p className="flex flex-wrap items-center gap-1.5 text-sm tabular-nums text-muted-foreground">
                    In {t(r.current.checkInAt)}
                    <ArrowRight aria-label="becomes" className="size-3.5" />
                    <span className="text-foreground">{t(r.requested.checkInAt)}</span>
                    <span aria-hidden="true">·</span>
                    Out {t(r.current.checkOutAt)}
                    <ArrowRight aria-label="becomes" className="size-3.5" />
                    <span className="text-foreground">{t(r.requested.checkOutAt)}</span>
                  </p>
                  <p className="text-sm">{r.reason}</p>
                  <p className="text-xs text-muted-foreground">
                    Sent {formatAppDateTime(r.submittedAt)} · Decides:{' '}
                    {r.deciderNames.join(', ') || 'HR'}
                    {r.decidedByName && r.decidedAt
                      ? ` · ${CORRECTION_REQUEST_STATUS_LABELS[r.status]} by ${r.decidedByName}, ${formatAppDateTime(r.decidedAt)}`
                      : ''}
                  </p>
                  {r.decisionNote ? (
                    <p className="rounded-md bg-muted/60 px-3 py-2 text-sm">“{r.decisionNote}”</p>
                  ) : null}
                </div>
                {r.allowedActions.length > 0 ? (
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {r.allowedActions.includes('approve') ? (
                      <Button
                        size="sm"
                        onClick={() => setPending({ request: r, action: 'approve' })}
                        aria-label={`Approve correction for ${r.employeeName}, ${formatDateKey(r.date)}`}
                      >
                        <Check aria-hidden="true" />
                        Approve
                      </Button>
                    ) : null}
                    {r.allowedActions.includes('decline') ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setPending({ request: r, action: 'decline' })}
                        aria-label={`Decline correction for ${r.employeeName}, ${formatDateKey(r.date)}`}
                      >
                        <X aria-hidden="true" />
                        Decline
                      </Button>
                    ) : null}
                    {r.allowedActions.includes('cancel') ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setPending({ request: r, action: 'cancel' })}
                        aria-label={`Cancel request for ${formatDateKey(r.date)}`}
                      >
                        Cancel request
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
          <div className="border-t p-4">
            <PaginationBar
              page={page}
              pageSize={pageSize}
              total={list.data.count}
              pageSizes={[10, 25, 50]}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size)
                setPage(1)
              }}
              itemLabel="requests"
            />
          </div>
        </>
      )}
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title={
          pending?.action === 'approve'
            ? 'Approve this correction?'
            : pending?.action === 'decline'
              ? 'Decline this correction?'
              : 'Cancel this request?'
        }
        description={
          pending?.action === 'approve'
            ? `The attendance of ${pending.request.employeeName} on ${formatDateKey(pending.request.date)} is changed to the requested times. The change is kept in the correction history and audit log.`
            : pending?.action === 'decline'
              ? 'The attendance record stays as it is. The employee sees your reason.'
              : 'Your request is withdrawn. You can send a new one later.'
        }
        confirmLabel={
          pending?.action === 'approve'
            ? 'Approve'
            : pending?.action === 'decline'
              ? 'Decline'
              : 'Cancel request'
        }
        cancelLabel="Back"
        destructive={pending?.action !== 'approve'}
        reason={
          pending?.action === 'decline'
            ? { label: 'Reason', minLength: CORRECTION_REASON_MIN_LENGTH }
            : undefined
        }
        isPending={decide.isPending}
        onConfirm={(note) => void confirm(note)}
      />
    </SectionCard>
  )
}
