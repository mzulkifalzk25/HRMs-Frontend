// Layout for login, password and invitation pages.
import { Outlet } from 'react-router'
import { Brand } from './shell/brand'

export function AuthLayout() {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="flex h-14 items-center justify-between px-4 sm:px-6">
        <Brand />
      </header>
      <main
        id="main-content"
        className="flex flex-1 items-start justify-center px-4 pt-8 pb-16 sm:pt-16"
      >
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
