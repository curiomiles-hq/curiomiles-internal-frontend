import { Badge } from '@/components/ui/badge'
import {
  DESTINATION_STATUS_LABELS,
  IMPORT_STATUS_LABELS,
  PUBLICATION_STATUS_LABELS,
  VERIFICATION_STATUS_LABELS,
  type DestinationStatus,
  type ImportJobStatus,
} from '@/pages/destination/destination-data'

export function DestinationStatusBadge({
  status,
}: {
  status: DestinationStatus
}) {
  const variant =
    status === 'published'
      ? 'default'
      : status === 'verified'
        ? 'secondary'
        : status === 'archived'
          ? 'outline'
          : status === 'pending_review'
            ? 'outline'
            : 'secondary'
  return <Badge variant={variant}>{DESTINATION_STATUS_LABELS[status]}</Badge>
}

export function VerificationStatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant={
        status === 'verified'
          ? 'default'
          : status === 'pending'
            ? 'outline'
            : 'secondary'
      }
    >
      {VERIFICATION_STATUS_LABELS[status] ?? status}
    </Badge>
  )
}

export function PublicationStatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant={
        status === 'published'
          ? 'default'
          : status === 'archived'
            ? 'outline'
            : 'secondary'
      }
    >
      {PUBLICATION_STATUS_LABELS[status] ?? status}
    </Badge>
  )
}

export function ImportStatusBadge({ status }: { status: ImportJobStatus }) {
  const variant =
    status === 'completed'
      ? 'default'
      : status === 'failed'
        ? 'destructive'
        : status === 'completed_with_errors'
          ? 'outline'
          : 'secondary'
  return <Badge variant={variant}>{IMPORT_STATUS_LABELS[status]}</Badge>
}
