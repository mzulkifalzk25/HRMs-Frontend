// Account menu (P2-T10): who is signed in, profile link, sign out (no confirmation, per plan).
// Mock mode adds "Switch demo user" and "Reset demo data" (D-098); neither exists in HTTP mode.
import { LogOut, RotateCcw, UserRound, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/feedback/confirm-dialog'
import { UserAvatar } from '@/components/shared/user-avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { fullName, initials, ROLE_LABELS, useAuth, useCurrentUser } from '@/features/authentication'
import { services, type MockControls } from '@/services/registry'

export function UserMenu({
  mockControls = services.mockControls,
}: {
  mockControls?: MockControls | null
}) {
  const user = useCurrentUser()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  async function signOut(message = 'You have been signed out.') {
    setSigningOut(true)
    await logout()
    toast.success(message)
    await navigate('/login', { replace: true })
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Account menu for ${fullName(user)}`}
            className="rounded-full"
          >
            <UserAvatar initials={initials(user)} className="size-7" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="space-y-0.5">
            <span className="block text-sm font-medium">{fullName(user)}</span>
            <span className="block truncate text-xs font-normal text-muted-foreground">
              {user.email}
            </span>
            <span className="block text-xs font-normal text-muted-foreground">
              {ROLE_LABELS[user.role]}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to="/profile">
              <UserRound aria-hidden="true" />
              My profile
            </Link>
          </DropdownMenuItem>
          {mockControls ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                Mock mode
              </DropdownMenuLabel>
              <DropdownMenuItem
                disabled={signingOut}
                onSelect={() => void signOut('Signed out. Pick another demo account.')}
              >
                <UsersRound aria-hidden="true" />
                Switch demo user
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setConfirmReset(true)}>
                <RotateCcw aria-hidden="true" />
                Reset demo data
              </DropdownMenuItem>
            </>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={signingOut} onSelect={() => void signOut()}>
            <LogOut aria-hidden="true" />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {mockControls ? (
        <ConfirmDialog
          open={confirmReset}
          onOpenChange={setConfirmReset}
          title="Reset demo data?"
          description="Every change made in mock mode (employees, attendance, leave, settings, notifications) is discarded and the fictional sample data is restored. You will be signed out."
          confirmLabel="Reset demo data"
          destructive
          onConfirm={() => mockControls.resetData()}
        />
      ) : null}
    </>
  )
}
