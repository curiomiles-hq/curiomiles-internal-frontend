import { Check, ChevronsUpDown, Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { listActivities } from '@/api/activities'
import { errorMessage } from '@/api/client'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { Activity } from '@/pages/supply/activity-data'

export interface EventActivitySelection {
  id: string
  name: string
  destination: string
}

interface EventActivityPickerProps {
  id?: string
  value: string
  selectedName?: string
  onChange: (selection: EventActivitySelection | null) => void
  disabled?: boolean
  invalid?: boolean
  ariaDescribedBy?: string
}

export function EventActivityPicker({
  id,
  value,
  selectedName,
  onChange,
  disabled = false,
  invalid = false,
  ariaDescribedBy,
}: EventActivityPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Activity[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!open) return
    setQuery('')
    setError(null)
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

  const displayLabel = value
    ? (selectedName || results.find((activity) => activity.id === value)?.name || 'Selected activity')
    : 'No event (optional)'

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-invalid={invalid || undefined}
          aria-describedby={ariaDescribedBy}
          className={cn(
            'flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-input bg-transparent px-2.5 py-2 text-left text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:hover:bg-input/50',
          )}
        >
          <span className={cn('truncate', !value && 'text-muted-foreground')}>
            {displayLabel}
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[min(32rem,calc(100vw-2rem))] p-0"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          inputRef.current?.focus()
        }}
      >
        <div className="border-b p-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search activities by name or destination..."
              className="pl-8"
              aria-label="Search activities"
            />
          </div>
        </div>
        <div
          className="max-h-80 overflow-y-auto p-1.5"
          role="listbox"
          aria-label="Activities"
        >
          <button
            type="button"
            role="option"
            aria-selected={value === ''}
            onClick={() => {
              onChange(null)
              setOpen(false)
            }}
            className={cn(
              'flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors',
              value === '' ? 'bg-primary/10' : 'hover:bg-muted',
            )}
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">No event</span>
              <span className="block text-xs text-muted-foreground">
                Not built around an activity event
              </span>
            </span>
            {value === '' ? <Check className="size-4 shrink-0 text-primary" /> : null}
          </button>

          {loading && results.length === 0 ? (
            <div className="space-y-2 p-1">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : error ? (
            <p className="p-3 text-sm text-destructive">{error}</p>
          ) : results.length === 0 ? (
            <p className="p-3 text-sm text-muted-foreground">No activities found.</p>
          ) : (
            <div className="space-y-1">
              {results.map((activity) => {
                const selected = activity.id === value
                return (
                  <button
                    key={activity.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange({
                        id: activity.id,
                        name: activity.name,
                        destination: activity.destination,
                      })
                      setOpen(false)
                    }}
                    className={cn(
                      'flex w-full items-start justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors',
                      selected ? 'bg-primary/10' : 'hover:bg-muted',
                    )}
                  >
                    <span className="min-w-0 flex-1 space-y-0.5">
                      <span className="block truncate text-sm font-medium">
                        {activity.name}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {activity.destination}
                        {activity.category?.name ? ` · ${activity.category.name}` : ''}
                      </span>
                    </span>
                    {selected ? (
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                    ) : null}
                  </button>
                )
              })}
              {loading ? (
                <p className="px-2 py-1 text-xs text-muted-foreground">Updating...</p>
              ) : null}
            </div>
          )}
        </div>
        <p className="border-t px-3 py-2 text-[11px] text-muted-foreground">
          Activities come from Supply → Activities. Type to search by name or destination.
        </p>
      </PopoverContent>
    </Popover>
  )
}
