// One-click login accounts (D-103, HR only): the backend emails each chosen person their login
// email and a temporary password; they choose their own at first sign-in. HR never sees passwords.
import { KeyRound } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/feedback/confirm-dialog'
import { Button } from '@/components/ui/button'
import { userMessage } from '@/services/api'
import { useCreateAccounts } from '../api/use-employees'
import type { CreateAccountsInput } from '../schemas/employee.schema'

type CreateAccountsButtonProps = {
  input: CreateAccountsInput
  label: string
  /** Confirmation text: who gets an email. */
  description: string
  variant?: ComponentProps<typeof Button>['variant']
}

export function CreateAccountsButton({
  input,
  label,
  description,
  variant = 'outline',
}: CreateAccountsButtonProps) {
  const [open, setOpen] = useState(false)
  const create = useCreateAccounts()

  function confirm() {
    create.mutate(input, {
      onSuccess: (result) => {
        setOpen(false)
        const sent = result.invited.length
        if (sent > 0)
          toast.success(`Login credentials emailed to ${sent} ${sent === 1 ? 'person' : 'people'}.`)
        if (result.skipped.length > 0) {
          const [first] = result.skipped
          toast.info(
            sent === 0 && result.skipped.length === 1 && first
              ? first.reason
              : `${result.skipped.length} skipped (inactive, already signed in, or already sent).`,
          )
        }
        if (sent === 0 && result.skipped.length === 0) toast.info('Nobody needs an account.')
      },
      onError: (error) => toast.error(userMessage(error)),
    })
  }

  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <KeyRound aria-hidden="true" />
        {label}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={label}
        description={description}
        confirmLabel="Send credentials"
        isPending={create.isPending}
        onConfirm={confirm}
      />
    </>
  )
}
