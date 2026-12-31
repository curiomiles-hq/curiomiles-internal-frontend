import { Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { listActivities } from '@/api/activities'
import { errorMessage } from '@/api/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import type { Activity } from '@/pages/supply/activity-data'
import type { ProductItineraryActivityItem } from '@/pages/products/product-data'

interface ActivityMultiPickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedIds: string[]
  onAdd?: (activities: ProductItineraryActivityItem[]) => void
  mode?: 'add' | 'change'
  currentActivity?: ProductItineraryActivityItem | null
  onChangeActivity?: (activity: ProductItineraryActivityItem) => void
}

export function ActivityMultiPickerDialog({
  open,
  onOpenChange,
  selectedIds,
  onAdd,
  mode = 'add',
  currentActivity = null,
  onChangeActivity,
}: ActivityMultiPickerDialogProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Activity[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<Record<string, Activity>>({})
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!open) return
    setQuery('')
    setError(null)
    setSelected({})
  }, [open])

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    let cancelled = false
    setLoading(true)
    const timer = window.setTimeout(() => {
      listActivities(
        { page: 1, limit: 50, q: query.trim() || undefined },
        controller.signal,
      )
        .then((result) => {
          if (!cancelled) setResults(result.data)
        })
        .catch((loadError: unknown) => {
          if (cancelled) return
          if (loadError instanceof DOMException && loadError.name === 'AbortError') return
          setError(errorMessage(loadError))
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 200)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [open, query])

  const toggle = (activity: Activity) => {
    setSelected((current) => {
      if (mode === 'change') {
        return current[activity.id] ? {} : { [activity.id]: activity }
      }
      const next = { ...current }
      if (next[activity.id]) delete next[activity.id]
      else next[activity.id] = activity
      return next
    })
  }

  const toItem = (activity: Activity): ProductItineraryActivityItem => ({
    type: 'activity',
    activityId: activity.id,
    leisure: mode === 'change' ? (currentActivity?.leisure ?? false) : false,
    name: activity.name,
    destination: activity.destination,
    categoryName: activity.category?.name ?? '',
    durationMinutes: activity.durationMinutes,
  })

  const selectedActivities = Object.values(selected)

  const handleAdd = () => {
    if (selectedActivities.length === 0) return
    if (mode === 'change') {
      onChangeActivity?.(toItem(selectedActivities[0]!))
    } else {
      onAdd?.(selectedActivities.map(toItem))
    }
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[85vh] overflow-y-auto sm:max-w-2xl"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          inputRef.current?.focus()
        }}
      >
        <DialogHeader>
          <DialogTitle>{mode === 'change' ? 'Change Activity' : 'Add Activities'}</DialogTitle>
          <DialogDescription>
            {mode === 'change'
              ? 'Search and select a replacement activity from Supply → Activities.'
              : 'Search and select one or more activities from Supply → Activities. You can reorder them after adding.'}
          </DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search activities by name or destination..."
            className="pl-8"
            aria-label="Search activities to add"
          />
        </div>
        <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
          {loading && results.length === 0 ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : error ? (
            <p className="p-3 text-sm text-destructive">{error}</p>
          ) : results.length === 0 ? (
            <p className="p-4 text-center text-sm text-muted-foreground">
              No activities found. Create activities in Supply → Activities first.
            </p>
          ) : (
            results.map((activity) => {
              const alreadyAdded =
                selectedIds.includes(activity.id) && activity.id !== currentActivity?.activityId
              const checked = Boolean(selected[activity.id])
              return (
                <label
                  key={activity.id}
                  className={`flex items-start gap-3 rounded-lg border p-3 transition-colors ${
                    alreadyAdded
                      ? 'cursor-default bg-muted/50 opacity-70'
                      : 'cursor-pointer hover:bg-muted'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={alreadyAdded || checked}
                    disabled={alreadyAdded}
                    onChange={() => toggle(activity)}
                    aria-label={`Select ${activity.name}`}
                    className="mt-0.5 size-4 accent-primary"
                  />
                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span className="block truncate text-sm font-medium">
                      {activity.name}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {activity.destination}
                      {activity.category?.name ? ` · ${activity.category.name}` : ''}
                    </span>
                  </span>
                  <Badge variant="secondary" className="shrink-0 font-normal">
                    {activity.durationMinutes === 480
                      ? 'Full Day'
                      : activity.durationMinutes === 240
                        ? 'Half Day'
                        : `${activity.durationMinutes} min`}
                  </Badge>
                </label>
              )
            })
          )}
          {loading && results.length > 0 ? (
            <p className="px-2 py-1 text-xs text-muted-foreground">Updating...</p>
          ) : null}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleAdd}
            disabled={selectedActivities.length === 0}
          >
            {mode === 'change'
              ? 'Change Activity'
              : `Add Selected${selectedActivities.length > 0 ? ` (${selectedActivities.length})` : ''}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
