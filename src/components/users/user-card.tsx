import { Briefcase, Building2, Mail, Pencil, Phone } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { User } from '@/pages/users/user-data'

interface UserCardProps {
  user: User
  onEdit?: () => void
}

function initialsFor(user: User): string {
  return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()
}

export function UserCard({ user, onEdit }: UserCardProps) {
  return (
    <Card className="flex h-full flex-col gap-0 py-0">
      <CardHeader className="gap-3 px-4 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {initialsFor(user)}
            </div>
            <div className="min-w-0">
              <CardTitle className="truncate text-base leading-snug sm:text-lg">
                {user.firstName} {user.lastName}
              </CardTitle>
              <p className="text-xs text-muted-foreground">{user.designation.name}</p>
            </div>
          </div>
          {onEdit ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onEdit}
              aria-label={`Edit ${user.firstName} ${user.lastName}`}
            >
              <Pencil />
              Edit
            </Button>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Badge variant="secondary">
            <Briefcase className="size-3" />
            {user.designation.name}
          </Badge>
          <Badge variant="outline">
            <Building2 className="size-3" />
            {user.department.name}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="mt-auto space-y-1.5 px-4 pt-4 pb-4 text-sm">
        <a
          href={`mailto:${user.email}`}
          className="flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
        >
          <Mail className="size-3.5 shrink-0" />
          <span className="break-all">{user.email}</span>
        </a>
        <a
          href={`tel:${user.phoneCountryCode}${user.phoneNumber}`}
          className="flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
        >
          <Phone className="size-3.5 shrink-0" />
          <span>
            {user.phoneCountryCode} {user.phoneNumber}
          </span>
        </a>
      </CardContent>
    </Card>
  )
}
