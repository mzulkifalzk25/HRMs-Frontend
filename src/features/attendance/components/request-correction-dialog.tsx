// Employee correction request (provisional D-099): pick the day, enter the right Pakistan times and
// explain what happened. A manager (or HR) approves it; nothing changes until then.
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormField } from '@/components/forms/form-field'
import { applyServerErrors } from '@/components/forms/server-errors'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { appTimeKey } from '@/lib/datetime'
import { useRequestCorrection } from '../api/use-attendance'
import {
  correctionRequestFormSchema,
  type AttendanceRecord,
  type CorrectionRequestFormValues,
  type CorrectionRequestInput,
} from '../schemas/attendance.schema'

/** `null` = closed; `{}` = a new request for any day; a record = prefilled for that day. */
export type CorrectionRequestTarget = { record?: AttendanceRecord; date?: string } | null

export function RequestCorrectionDialog({
  target,
  today,
  onClose,
}: {
  target: CorrectionRequestTarget
  today: string
  onClose: () => void
}) {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {target ? (
          <RequestForm
            key={target.record?.id ?? target.date ?? 'new'}
            target={target}
            today={today}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function RequestForm({
  target,
  today,
  onClose,
}: {
  target: NonNullable<CorrectionRequestTarget>
  today: string
  onClose: () => void
}) {
  const request = useRequestCorrection()
  const record = target.record
  const form = useForm<CorrectionRequestFormValues, unknown, CorrectionRequestInput>({
    resolver: zodResolver(correctionRequestFormSchema(today)),
    defaultValues: {
      date: record?.date ?? target.date ?? today,
      checkIn: record?.checkInAt ? appTimeKey(record.checkInAt) : '',
      checkOut: record?.checkOutAt ? appTimeKey(record.checkOutAt) : '',
      reason: '',
    },
  })
  const errors = form.formState.errors

  const submit = form.handleSubmit(async (input) => {
    try {
      await request.mutateAsync(input)
      toast.success('Correction request sent. You will be notified of the decision.')
      onClose()
    } catch (error) {
      const message = applyServerErrors(error, form.setError, ['date', 'reason'])
      const fieldErrors = (error as { fieldErrors?: Record<string, string[]> }).fieldErrors ?? {}
      if (fieldErrors.checkInAt?.[0])
        form.setError('checkIn', { message: fieldErrors.checkInAt[0] })
      if (fieldErrors.checkOutAt?.[0])
        form.setError('checkOut', { message: fieldErrors.checkOutAt[0] })
      form.setError('root', { message })
    }
  })

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Request an attendance correction</DialogTitle>
        <DialogDescription>
          Use this for a missed check-in or check-out, or wrong times. Enter the correct Pakistan
          times; your manager (or HR) reviews the request before anything changes.
        </DialogDescription>
      </DialogHeader>
      <FormField label="Day" error={errors.date?.message}>
        {(c) => (
          <Input
            {...c}
            type="date"
            max={today}
            readOnly={Boolean(record)}
            {...form.register('date')}
          />
        )}
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Check-in" error={errors.checkIn?.message}>
          {(c) => <Input {...c} type="time" step={1} {...form.register('checkIn')} />}
        </FormField>
        <FormField
          label="Check-out"
          error={errors.checkOut?.message}
          hint="Leave empty if you have not checked out yet."
        >
          {(c) => <Input {...c} type="time" step={1} {...form.register('checkOut')} />}
        </FormField>
      </div>
      <FormField label="What happened? (required)" error={errors.reason?.message}>
        {(c) => (
          <Textarea
            {...c}
            rows={3}
            placeholder="For example: forgot to check out after the client call"
            {...form.register('reason')}
          />
        )}
      </FormField>
      {errors.root?.message ? (
        <p
          role="alert"
          className="rounded-md bg-destructive-subtle px-3 py-2 text-sm text-destructive-subtle-foreground"
        >
          {errors.root.message}
        </p>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Sending…' : 'Send request'}
        </Button>
      </DialogFooter>
    </form>
  )
}
