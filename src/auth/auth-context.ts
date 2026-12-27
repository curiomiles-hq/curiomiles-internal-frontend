import { createContext, useContext } from 'react'

import type { AuthSession } from '@/api/auth'
import type { PermissionKey } from '@/pages/access/access-data'
import type { User } from '@/pages/users/user-data'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export interface AuthContextValue {
  status: AuthStatus
  user: User | null
  permissions: PermissionKey[]
  signIn: (session: AuthSession) => void
  signOut: () => void
  can: (permission: PermissionKey) => boolean
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
