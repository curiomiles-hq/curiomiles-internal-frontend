import { Check, ChevronsUpDown, MapPin, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { errorMessage } from '@/api/client'
import { searchDestinations } from '@/api/destinations'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { DestinationStatusBadge } from '@/components/destination/status-badges'
import type { Destination } from '@/pages/destination/destination-data'

export interface DestinationSelection {
  id: string
  name: string
}

interface DestinationSearchPickerProps {
  id?: string
  value: string
  destinationId: string | null
  onChange: (selection: DestinationSelection | null) => void
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  clearable?: boolean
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

export function DestinationSearchPicker({
  id,
  value,
  destinationId,
  onChange,
  placeholder = 'Search and select destination',
  disabled = false,
  invalid = false,
  clearable = true,
  ariaDescribedBy,
}: DestinationSearchPickerProps) {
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

  const handleSelect = (destination: Destination) => {
    onChange({ id: destination.id, name: destination.name })
    setOpen(false)
  }

  return (
    <div className="relative w-full">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            id={id}
            variant="outline"
            disabled={disabled}
            aria-invalid={invalid || undefined}
            aria-describedby={ariaDescribedBy}
            className="h-auto min-h-9 w-full min-w-0 justify-between gap-2 px-2.5 py-2 pr-16 text-left font-normal"
          >
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <MapPin className="size-4 shrink-0 text-muted-foreground" />
              <span
                className={`min-w-0 flex-1 truncate ${
                  value ? '' : 'text-muted-foreground'
                }`}
              >
                {value || placeholder}
              </span>
              {destinationId ? (
                <Badge variant="secondary" className="hidden shrink-0 sm:inline-flex">
                  Attached
                </Badge>
              ) : value ? (
                <Badge variant="outline" className="hidden shrink-0 sm:inline-flex">
                  Not linked
                </Badge>
              ) : null}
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
                  const selected = destination.id === destinationId
                  const location = destinationLocation(destination)
                  return (
                    <button
                      key={destination.id}
                      type="button"
                      onClick={() => handleSelect(destination)}
                      className={`flex w-full items-start justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${
                        selected ? 'bg-primary/10' : 'hover:bg-muted'
                      }`}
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
            Results come from the Destination service (My Destinations).
          </p>
        </PopoverContent>
      </Popover>
      {clearable && (value || destinationId) ? (
        <button
          type="button"
          aria-label="Clear destination"
          disabled={disabled}
          onClick={() => onChange(null)}
          className="absolute top-1/2 right-8 z-10 grid size-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  )
}
