// First sign-in with an emailed temporary password (D-103): the person chooses their own password
// before anything else. The API refuses every other call (403 `password_change_required`) until
// then; this page is the only place the guards let them go.
import { zodResolver } from '@hookform/resolvers/zod'
import { KeyRound } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { FormField } from '@/components/forms/form-field'
import { PasswordInput } from '@/components/forms/password-input'
import { Button } from '@/components/ui/button'
import { userMessage } from '@/services/api'
import { AuthCard } from '../components/auth-card'
import { PasswordRequirements } from '../components/password-requirements'
import { dashboardPathForRole } from '../lib/role-routes'
import { changePasswordSchema, type ChangePasswordFormValues } from '../schemas/auth.schema'
import { useAuth } from '../session/auth-context'

export function ChangePasswordPage() {
  const { state, changePassword, logout } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', password: '', confirmPassword: '' },
    mode: 'onTouched',
  })
  const password = useWatch({ control: form.control, name: 'password' })
  const { errors, isSubmitting } = form.formState

  if (state.status !== 'authenticated') return null
  const email = state.user.email

  async function onSubmit(values: ChangePasswordFormValues) {
    setServerError(null)
    try {
      const user = await changePassword(values.currentPassword, values.password)
      navigate(dashboardPathForRole(user.role), { replace: true })
    } catch (error) {
      setServerError(userMessage(error))
    }
  }

  return (
    <AuthCard
      title="Choose your password"
      description={
        <>
          You signed in as <span className="font-medium text-foreground">{email}</span> with the
          temporary password from your email. Choose your own password to continue.
        </>
      }
      footer={
        <button
          type="button"
          className="font-medium text-primary hover:underline"
          onClick={() => void logout()}
        >
          Sign out
        </button>
      }
    >
      <form noValidate className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
        <FormField label="Temporary password" error={errors.currentPassword?.message}>
          {(control) => (
            <PasswordInput
              {...control}
              autoComplete="current-password"
              {...form.register('currentPassword')}
            />
          )}
        </FormField>
        <FormField
          label="New password"
          error={errors.password?.message}
          hint={<PasswordRequirements password={password} />}
        >
          {(control) => (
            <PasswordInput
              {...control}
              autoComplete="new-password"
              {...form.register('password')}
            />
          )}
        </FormField>
        <FormField label="Confirm new password" error={errors.confirmPassword?.message}>
          {(control) => (
            <PasswordInput
              {...control}
              autoComplete="new-password"
              {...form.register('confirmPassword')}
            />
          )}
        </FormField>
        {serverError ? (
          <p
            role="alert"
            className="rounded-md bg-destructive-subtle px-3 py-2 text-sm text-destructive-subtle-foreground"
          >
            {serverError}
          </p>
        ) : null}
        <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
          <KeyRound aria-hidden="true" />
          {isSubmitting ? 'Saving…' : 'Save password and continue'}
        </Button>
      </form>
    </AuthCard>
  )
}
