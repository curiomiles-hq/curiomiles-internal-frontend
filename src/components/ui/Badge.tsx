import type { ReactNode } from 'react'

import type { InternalUserStatus } from '../../api/types'

type Tone = 'success' | 'warning' | 'danger' | 'neutral' | 'info' | 'accent'

interface BadgeProps {
  tone?: Tone
  children: ReactNode
  className?: string
}

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return <span className={`badge badge-${tone} ${className}`.trim()}>{children}</span>
}

type AnyStatus = InternalUserStatus | 'active' | 'inactive'

const STATUS_TONE: Record<AnyStatus, Tone> = {
  active: 'success',
  inactive: 'neutral',
  suspended: 'danger',
}

export function StatusBadge({ status }: { status: AnyStatus }) {
  return (
    <Badge tone={STATUS_TONE[status]}>
      <span className="status-dot" />
      {status}
    </Badge>
  )
}
