import { useQueryClient } from '@tanstack/react-query'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { getAuthToken, clearAuthToken, setAuthToken } from '../api/client'
import { getCurrentProfile } from '../api/endpoints'
import type { AuthSession, InternalGroup, InternalRole, InternalUser } from '../api/types'
import { hasPermission } from './permissions'

type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

interface AuthContextValue {
  status: AuthStatus
  user: InternalUser | null
  roles: InternalRole[]
  groups: InternalGroup[]
  permissions: string[]
  signIn: (session: AuthSession) => void
  signOut: () => void
  can: (permission: string) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<InternalUser | null>(null)
  const [roles, setRoles] = useState<InternalRole[]>([])
  const [groups, setGroups] = useState<InternalGroup[]>([])
  const [permissions, setPermissions] = useState<string[]>([])

  const reset = useCallback(() => {
    clearAuthToken()
    setUser(null)
    setRoles([])
    setGroups([])
    setPermissions([])
    setStatus('anonymous')
    queryClient.clear()
  }, [queryClient])

  useEffect(() => {
    let cancelled = false

    if (!getAuthToken()) {
      setStatus('anonymous')
      return
    }

    getCurrentProfile()
      .then((profile) => {
        if (cancelled) {
          return
        }
        setUser(profile.user)
        setRoles(profile.roles)
        setGroups(profile.groups)
        setPermissions(profile.permissions)
        setStatus('authenticated')
      })
      .catch(() => {
        if (!cancelled) {
          reset()
        }
      })

    return () => {
      cancelled = true
    }
  }, [reset])

  useEffect(() => {
    const handleUnauthorized = () => reset()
    window.addEventListener('curiomiles:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('curiomiles:unauthorized', handleUnauthorized)
  }, [reset])

  const signIn = useCallback(
    (session: AuthSession) => {
      setAuthToken(session.accessToken)
      setUser(session.user)
      setRoles(session.roles)
      setGroups(session.groups)
      setPermissions(session.permissions)
      setStatus('authenticated')
      queryClient.clear()
    },
    [queryClient],
  )

  const can = useCallback(
    (permission: string) => hasPermission(permissions, permission),
    [permissions],
  )

  const value = useMemo(
    () => ({
      status,
      user,
      roles,
      groups,
      permissions,
      signIn,
      signOut: reset,
      can,
    }),
    [status, user, roles, groups, permissions, signIn, reset, can],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.')
  }
  return context
}
