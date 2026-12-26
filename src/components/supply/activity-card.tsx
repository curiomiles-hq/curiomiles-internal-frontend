import { Clock, Compass, MapPin, Pencil } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { activityDurationLabel, type Activity } from '@/pages/supply/activity-data'

interface ActivityCardProps {
  activity: Activity
  onEdit?: () => void
}

export function ActivityCard({ activity, onEdit }: ActivityCardProps) {
  const coverPhoto = activity.photos[0]
  const morePhotos = activity.photos.slice(1)

  return (
    <Card className="flex h-full flex-col gap-0 overflow-hidden py-0">
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        {coverPhoto ? (
          <img
            src={coverPhoto}
            alt={activity.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Compass className="size-8" />
            No photo
          </div>
        )}
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <Badge variant="secondary">{activity.category.name}</Badge>
          <Badge variant="outline" className="bg-background/80 backdrop-blur">
            <Clock className="size-3" />
            {activityDurationLabel(activity.durationMinutes)}
          </Badge>
        </div>
        {activity.photos.length > 1 ? (
          <Badge variant="secondary" className="absolute right-3 bottom-3">
            {activity.photos.length} photos
          </Badge>
        ) : null}
      </div>

      <CardHeader className="gap-2 px-4 pt-4">
        <CardTitle className="text-base leading-snug sm:text-lg">{activity.name}</CardTitle>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" />
            {activity.destination}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3.5" />
            {activity.durationMinutes} min
          </span>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-4">
        <div className="space-y-1.5 text-sm">
          <p className="flex items-start gap-1.5">
            <span className="shrink-0 text-xs font-medium text-muted-foreground">Start</span>
            <span>{activity.startLocation}</span>
          </p>
          <p className="flex items-start gap-1.5">
            <span className="shrink-0 text-xs font-medium text-muted-foreground">End</span>
            <span>{activity.endLocation}</span>
          </p>
        </div>

        {activity.description ? (
          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {activity.description}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground italic">No description added.</p>
        )}

        {morePhotos.length > 0 ? (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">More photos</p>
            <div className="flex flex-wrap gap-2">
              {morePhotos.map((photo, index) => (
                <img
                  key={`${photo}-${index}`}
                  src={photo}
                  alt={`${activity.name} photo ${index + 2}`}
                  loading="lazy"
                  className="size-16 rounded-md object-cover"
                />
              ))}
            </div>
          </div>
        ) : null}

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
