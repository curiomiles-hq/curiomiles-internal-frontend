import { Globe2, LockKeyhole, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'

import { loginWithGoogle, type AuthSession } from '@/api/auth'
import { errorMessage } from '@/api/client'
import { AuthLoadingScreen } from '@/auth/require-auth'
import { useAuth } from '@/auth/auth-context'
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button'
import { ModeToggle } from '@/components/mode-toggle'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent } from '@/components/ui/card'

export function LoginPage() {
  const { status, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const state = location.state as { from?: string } | null
  const redirectTo =
    state?.from && state.from !== '/login' && !state.from.startsWith('/login')
      ? state.from
      : '/'

  if (status === 'loading') {
    return <AuthLoadingScreen />
  }

  if (status === 'authenticated') {
    return <Navigate to={redirectTo} replace />
  }

  const handleGoogleLogin = async (idToken: string) => {
    setError(null)
    setPending(true)
    try {
      const session: AuthSession = await loginWithGoogle(idToken)
      signIn(session)
      navigate(redirectTo, { replace: true })
    } catch (loginError) {
      setError(errorMessage(loginError))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="relative grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <div className="absolute top-4 right-4 z-10">
        <ModeToggle />
      </div>

      <section className="hidden flex-col justify-between border-r bg-muted/30 p-10 lg:flex">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-primary text-base font-semibold text-primary-foreground">
            C
          </span>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold">Curiomiles</span>
            <span className="text-xs text-muted-foreground">Internal tools</span>
          </div>
        </div>

        <div className="max-w-md space-y-3">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Operations workspace
          </p>
          <h1 className="text-4xl leading-tight font-semibold tracking-tight">
            Keep every mile of the business moving.
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            One place for supply, people, and access across the Curiomiles team.
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          Private workspace · Authorized Curiomiles staff only
        </p>
      </section>

      <main className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm space-y-6">
          <div className="flex items-center gap-3 lg:hidden">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-base font-semibold text-primary-foreground">
              C
            </span>
            <span className="text-sm font-semibold">Curiomiles Internal</span>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Welcome
            </p>
            <h2 className="text-2xl font-semibold tracking-tight">
              Sign in to the workspace
            </h2>
            <p className="text-sm text-muted-foreground">
              Use your Curiomiles Google account to continue. Access is limited to
              onboarded @curiomiles.com accounts.
            </p>
          </div>

          {error ? (
            <Alert variant="destructive">
              <ShieldCheck />
              <AlertTitle>Could not sign in</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-3">
            <GoogleSignInButton
              onCredential={(token) => void handleGoogleLogin(token)}
              disabled={pending}
            />
            {pending ? (
              <p className="text-center text-xs text-muted-foreground sm:text-left">
                Verifying your Google account...
              </p>
            ) : null}
          </div>

          <Card className="bg-muted/40 py-3">
            <CardContent className="flex items-start gap-2.5 px-4 text-xs text-muted-foreground">
              <Globe2 className="mt-0.5 size-4 shrink-0" />
              <span>
                Google sign-in is limited to <strong>@curiomiles.com</strong>. New team
                members need to be onboarded in Users before they can sign in.
              </span>
            </CardContent>
          </Card>

          <div className="flex items-center justify-between gap-3 border-t pt-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <LockKeyhole className="size-3.5" />
              Google SSO only
            </span>
            <span>
              Need access? Contact{' '}
              <strong className="font-medium text-foreground">founders@curiomiles.com</strong>
            </span>
          </div>
        </div>
      </main>
    </div>
  )
}
