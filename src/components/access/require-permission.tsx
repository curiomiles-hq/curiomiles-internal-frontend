import { LockKeyhole } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { useAuth } from '@/auth/auth-context'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { PermissionKey } from '@/pages/access/access-data'

interface RequirePermissionProps {
  permission: PermissionKey
  children: ReactNode
}

export function RequirePermission({ permission, children }: RequirePermissionProps) {
  const { can } = useAuth()

  if (!can(permission)) {
    return (
      <div className="mx-auto flex w-full max-w-lg items-center justify-center py-10">
        <Card className="w-full">
          <CardHeader>
            <div className="mb-1 grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
              <LockKeyhole className="size-5" />
            </div>
            <CardTitle>No access to this tab</CardTitle>
            <CardDescription>
              Your department and designation do not grant access to this section. Ask an
              administrator to update your permissions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link to="/">Back to Home</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}
