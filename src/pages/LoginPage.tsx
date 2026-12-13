import {
  ArrowRight,
  Eye,
  EyeOff,
  Globe2,
  LockKeyhole,
  Mail,
  MapPinned,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'

import { errorMessage } from '../api/client'
import { loginWithGoogle, loginWithPassword } from '../api/endpoints'
import { useAuth } from '../auth/AuthContext'
import { GoogleSignInButton } from '../components/GoogleSignInButton'
import { Button } from '../components/ui/Button'
import { Field } from '../components/ui/Field'

const PASSWORD_LOGIN_ENABLED =
  (import.meta.env.VITE_ENABLE_PASSWORD_LOGIN ?? '').trim().toLowerCase() === 'true'

export function LoginPage() {
  const { status, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState<'password' | 'google' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const redirectTo =
    (location.state as { from?: string } | null)?.from &&
    (location.state as { from?: string }).from !== '/login'
      ? (location.state as { from: string }).from
      : '/'

  if (status === 'authenticated') {
    return <Navigate to={redirectTo} replace />
  }

  const completeSignIn = (session: Parameters<typeof signIn>[0]) => {
    signIn(session)
    navigate(redirectTo, { replace: true })
  }

  const handlePasswordLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    if (!email.trim() || !password) {
      setError('Enter your work email and password.')
      return
    }

    setPending('password')
    try {
      const session = await loginWithPassword(email.trim(), password)
      completeSignIn(session)
    } catch (loginError) {
      setError(errorMessage(loginError))
    } finally {
      setPending(null)
    }
  }

  const handleGoogleLogin = async (idToken: string) => {
    setError(null)
    setPending('google')
    try {
      const session = await loginWithGoogle(idToken)
      completeSignIn(session)
    } catch (loginError) {
      setError(errorMessage(loginError))
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="login-page">
      <section className="login-brand-panel">
        <div className="login-brand-top">
          <span className="brand-mark brand-mark-large">C</span>
          <div>
            <strong>Curiomiles</strong>
            <span>Internal tools</span>
          </div>
        </div>

        <div className="login-brand-copy">
          <p className="login-eyebrow">Operations workspace</p>
          <h1>Keep every mile of the business moving.</h1>
          <p>
            One place for destination operations, team access, and the people who
            keep Curiomiles running.
          </p>
        </div>

        <div className="login-feature-list">
          <div className="login-feature">
            <span>
              <MapPinned size={18} />
            </span>
            <div>
              <strong>Destination Management System</strong>
              <p>Curate city destinations from the geographic reference dataset.</p>
            </div>
          </div>
          <div className="login-feature">
            <span>
              <Users size={18} />
            </span>
            <div>
              <strong>Teams, roles, and access</strong>
              <p>Organize departments, designations, groups, and permissions.</p>
            </div>
          </div>
          <div className="login-feature">
            <span>
              <ShieldCheck size={18} />
            </span>
            <div>
              <strong>Company-account security</strong>
              <p>Google SSO restricted to the Curiomiles workspace.</p>
            </div>
          </div>
        </div>

        <p className="login-brand-footer">
          Private workspace · Authorized Curiomiles staff only
        </p>
      </section>

      <section className="login-form-panel">
        <div className="login-card">
          <div className="login-mobile-brand">
            <span className="brand-mark">C</span>
            <strong>Curiomiles Internal</strong>
          </div>

          <div className="login-heading">
            <p className="page-eyebrow">Welcome back</p>
            <h2>Sign in to the workspace</h2>
            <p>
              {PASSWORD_LOGIN_ENABLED
                ? 'Use your Curiomiles Google account, or the password issued by an administrator.'
                : 'Use your Curiomiles Google account to sign in.'}
            </p>
          </div>

          {error ? (
            <div className="form-alert" role="alert">
              {error}
            </div>
          ) : null}

          {PASSWORD_LOGIN_ENABLED ? (
            <>
              <form className="login-form" onSubmit={handlePasswordLogin}>
                <Field label="Work email" htmlFor="login-email">
                  <div className="input-with-icon">
                    <Mail size={16} aria-hidden="true" />
                    <input
                      id="login-email"
                      className="input"
                      type="email"
                      autoComplete="email"
                      placeholder="you@curiomiles.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                  </div>
                </Field>

                <Field label="Password" htmlFor="login-password">
                  <div className="input-with-icon input-with-action">
                    <LockKeyhole size={16} aria-hidden="true" />
                    <input
                      id="login-password"
                      className="input"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Your password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    <button
                      type="button"
                      className="input-action"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </Field>

                <Button
                  type="submit"
                  variant="primary"
                  loading={pending === 'password'}
                  disabled={pending !== null}
                  icon={<ArrowRight size={16} />}
                  className="login-submit"
                >
                  Sign in
                </Button>
              </form>

              <div className="login-divider">
                <span>or continue with</span>
              </div>
            </>
          ) : null}

          <GoogleSignInButton
            onCredential={(token) => void handleGoogleLogin(token)}
            disabled={pending !== null}
          />

          <div className="login-domain-note">
            <Globe2 size={15} />
            <span>
              Google sign-in is limited to <strong>@curiomiles.com</strong>. New
              team members need access provisioned first.
            </span>
          </div>
        </div>

        <p className="login-footer">
          Curiomiles internal workspace · Need access? Contact{' '}
          <strong>founders@curiomiles.com</strong>
        </p>
      </section>
    </div>
  )
}
