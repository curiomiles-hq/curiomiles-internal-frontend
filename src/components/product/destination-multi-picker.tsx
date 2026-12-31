import { Check, ChevronsUpDown, MapPin, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { errorMessage } from '@/api/client'
import { searchDestinations } from '@/api/destinations'
import { DestinationStatusBadge } from '@/components/destination/status-badges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import type { Destination } from '@/pages/destination/destination-data'
import { cn } from '@/lib/utils'

export interface DestinationSelection {
  id: string
  name: string
}

interface DestinationMultiPickerProps {
  id?: string
  selected: DestinationSelection[]
  primaryId: string | null
  onChange: (selected: DestinationSelection[], primaryId: string | null) => void
  disabled?: boolean
  invalid?: boolean
  ariaDescribedBy?: string
}

function destinationLocation(destination: Destination): string {
  return [
    destination.cityName,
    destination.admin2Name,
    destination.admin1Name,
    destination.countryName,
  ]
    .filter((value) => value && value.trim().length > 0)
    .join(', ')
}

export function DestinationMultiPicker({
  id,
  selected,
  primaryId,
  onChange,
  disabled = false,
  invalid = false,
  ariaDescribedBy,
}: DestinationMultiPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Destination[]>([])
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
    const timer = window.setTimeout(() => {
      setLoading(true)
      setError(null)
      searchDestinations(
        {
          q: query.trim() || undefined,
          limit: 20,
        },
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

  const handleRemove = (idToRemove: string) => {
    const nextSelected = selected.filter((item) => item.id !== idToRemove)
    if (nextSelected.length === 0) {
      onChange([], null)
      return
    }
    const nextPrimary =
      primaryId && primaryId !== idToRemove && nextSelected.some((item) => item.id === primaryId)
        ? primaryId
        : nextSelected[0]!.id
    onChange(nextSelected, nextPrimary)
  }

  const handleToggle = (destination: Destination) => {
    const exists = selected.some((item) => item.id === destination.id)
    if (exists) {
      handleRemove(destination.id)
      return
    }
    const nextSelected = [...selected, { id: destination.id, name: destination.name }]
    const nextPrimary =
      primaryId && nextSelected.some((item) => item.id === primaryId)
        ? primaryId
        : destination.id
    onChange(nextSelected, nextPrimary)
  }

  return (
    <div className="space-y-2">
      {selected.length > 0 ? (
        <div className="space-y-1.5" role="radiogroup" aria-label="Selected destinations">
          {selected.map((destination) => {
            const isPrimary = destination.id === primaryId
            return (
              <div
                key={destination.id}
                className={cn(
                  'flex flex-wrap items-center gap-2 rounded-lg border px-2.5 py-2',
                  isPrimary && 'border-primary/40 bg-primary/5',
                )}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={isPrimary}
                  aria-label={`Make ${destination.name} the primary destination`}
                  disabled={disabled}
                  onClick={() => onChange(selected, destination.id)}
                  className={cn(
                    'flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors disabled:pointer-events-none disabled:opacity-60',
                    isPrimary
                      ? 'border-primary bg-primary/10 font-medium text-primary'
                      : 'border-border text-muted-foreground hover:bg-muted',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-3.5 place-items-center rounded-full border',
                      isPrimary ? 'border-primary' : 'border-muted-foreground/50',
                    )}
                  >
                    {isPrimary ? <span className="size-1.5 rounded-full bg-primary" /> : null}
                  </span>
                  {isPrimary ? 'Primary' : 'Set primary'}
                </button>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {destination.name}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={disabled}
                  onClick={() => handleRemove(destination.id)}
                  aria-label={`Remove ${destination.name}`}
                >
                  <X />
                </Button>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed px-3 py-2.5 text-xs text-muted-foreground">
          No destinations selected yet. The first destination you add becomes the primary
          destination.
        </div>
      )}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            id={id}
            variant="outline"
            disabled={disabled}
            aria-invalid={invalid || undefined}
            aria-describedby={ariaDescribedBy}
            className="h-9 w-full justify-between gap-2 px-2.5 font-normal"
          >
            <span className="flex min-w-0 items-center gap-2">
              <MapPin className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate">
                {selected.length > 0
                  ? `Add more destinations (${selected.length} selected)`
                  : 'Search and choose destinations'}
              </span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[min(30rem,calc(100vw-2rem))] p-0"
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
                placeholder="Search destinations from destination service..."
                className="pl-8"
                aria-label="Search destinations"
              />
            </div>
          </div>
          <div className="max-h-80 overflow-y-auto p-1.5">
            {loading && results.length === 0 ? (
              <div className="space-y-2 p-1">
                {Array.from({ length: 4 }, (_, index) => (
                  <Skeleton key={index} className="h-14 w-full rounded-lg" />
                ))}
              </div>
            ) : error ? (
              <p className="p-3 text-sm text-destructive">{error}</p>
            ) : results.length === 0 ? (
              <div className="p-4 text-center text-sm text-muted-foreground">
                <p>No destinations found.</p>
                <p className="mt-1 text-xs">
                  Create destinations in Destination → My Destinations first.
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {results.map((destination) => {
                  const isSelected = selected.some((item) => item.id === destination.id)
                  const location = destinationLocation(destination)
                  return (
                    <button
                      key={destination.id}
                      type="button"
                      onClick={() => handleToggle(destination)}
                      className={cn(
                        'flex w-full items-start justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors',
                        isSelected ? 'bg-primary/10' : 'hover:bg-muted',
                      )}
                      aria-pressed={isSelected}
                    >
                      <span className="min-w-0 flex-1 space-y-0.5">
                        <span className="block truncate text-sm font-medium">
                          {destination.name}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {location || destination.countryName}
                        </span>
                        <span className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {destination.category ? (
                            <Badge variant="secondary" className="font-normal">
                              {destination.category.name}
                            </Badge>
                          ) : null}
                          <DestinationStatusBadge status={destination.status} />
                        </span>
                      </span>
                      {isSelected ? (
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
            Choose one or more curated destinations. The primary destination is highlighted in
            the selected list and can be changed there.
          </p>
        </PopoverContent>
      </Popover>
    </div>
  )
}
