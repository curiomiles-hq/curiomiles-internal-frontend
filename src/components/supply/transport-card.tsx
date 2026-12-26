import { Bike, BusFront, Car, Pencil, UserRound, Users } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Transport } from '@/pages/supply/transport-data'

interface TransportCardProps {
  transport: Transport
  onEdit?: () => void
}

function TransportKindIcon({ kindName }: { kindName: string }) {
  if (kindName === 'Group Vehicle') return <BusFront className="size-8 text-muted-foreground" />
  if (kindName === 'Car') return <Car className="size-8 text-muted-foreground" />
  if (kindName === 'Bike') return <Bike className="size-8 text-muted-foreground" />
  return <BusFront className="size-8 text-muted-foreground" />
}

export function TransportCard({ transport, onEdit }: TransportCardProps) {
  return (
    <Card className="flex h-full flex-col gap-0 overflow-hidden py-0">
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        {transport.photoUrl ? (
          <img
            src={transport.photoUrl}
            alt={transport.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <TransportKindIcon kindName={transport.kind.name} />
            No photo
          </div>
        )}
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <Badge variant="secondary">{transport.kind.name}</Badge>
          <Badge variant="outline" className="bg-background/80 backdrop-blur">
            {transport.drivenBy.name}
          </Badge>
        </div>
      </div>

      <CardHeader className="gap-2 px-4 pt-4">
        <CardTitle className="text-base leading-snug sm:text-lg">{transport.name}</CardTitle>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5" />
            Capacity {transport.capacity}
          </span>
          <span className="inline-flex items-center gap-1">
            <UserRound className="size-3.5" />
            {transport.drivenBy.name}
          </span>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-4">
        {transport.description ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {transport.description}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground italic">No description added.</p>
        )}

        {onEdit ? (
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
            <Button type="button" variant="secondary" size="sm" onClick={onEdit}>
              <Pencil />
              Edit
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
