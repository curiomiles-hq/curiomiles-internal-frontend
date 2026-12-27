import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { getCurrentSession, type AuthSession } from '@/api/auth'
import {
  clearAuthToken,
  getAuthToken,
  setAuthToken,
  UNAUTHORIZED_EVENT,
} from '@/api/client'
import {
  AuthContext,
  type AuthContextValue,
  type AuthStatus,
} from '@/auth/auth-context'
import type { PermissionKey } from '@/pages/access/access-data'
import type { User } from '@/pages/users/user-data'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(() =>
    getAuthToken() ? 'loading' : 'anonymous',
  )
  const [user, setUser] = useState<User | null>(null)
  const [permissions, setPermissions] = useState<PermissionKey[]>([])

  const reset = useCallback(() => {
    clearAuthToken()
    setUser(null)
    setPermissions([])
    setStatus('anonymous')
  }, [])

  useEffect(() => {
    if (!getAuthToken()) {
      return
    }
    const controller = new AbortController()
    let cancelled = false

    getCurrentSession(controller.signal)
      .then((profile) => {
        if (cancelled) return
        setUser(profile.user)
        setPermissions(profile.permissions)
        setStatus('authenticated')
      })
      .catch((error: unknown) => {
        if (cancelled) return
        if (error instanceof DOMException && error.name === 'AbortError') {
          return
        }
        reset()
      })

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [reset])

  useEffect(() => {
    const handleUnauthorized = () => reset()
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [reset])

  const signIn = useCallback((session: AuthSession) => {
    setAuthToken(session.accessToken)
    setUser(session.user)
    setPermissions(session.permissions)
    setStatus('authenticated')
  }, [])

  const value = useMemo<AuthContextValue>(() => {
    const can = (permission: PermissionKey): boolean => {
      if (permission === 'users.view') {
        return permissions.includes('users.view') || permissions.includes('users.manage')
      }
      return permissions.includes(permission)
    }

    return {
      status,
      user,
      permissions,
      signIn,
      signOut: reset,
      can,
    }
  }, [permissions, reset, signIn, status, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
