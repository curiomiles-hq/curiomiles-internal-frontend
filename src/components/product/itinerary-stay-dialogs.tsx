import { Check, Plus, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { errorMessage } from '@/api/client'
import { listStays } from '@/api/stays'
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
import { cn } from '@/lib/utils'
import type { ProductItineraryStayItem } from '@/pages/products/product-data'
import type { Stay } from '@/pages/supply/stay-data'

interface StayPickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedIds: string[]
  onSelect: (stay: ProductItineraryStayItem) => void
}

export function StayPickerDialog({
  open,
  onOpenChange,
  selectedIds,
  onSelect,
}: StayPickerDialogProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Stay[]>([])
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
      listStays(
        {
          page: 1,
          limit: 50,
          q: query.trim() || undefined,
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
          <DialogTitle>Add Stay</DialogTitle>
          <DialogDescription>
            Choose a stay from Supply → Stays. Click a stay to add it to this day and tier.
          </DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search stays..."
            className="pl-8"
            aria-label="Search stays"
          />
        </div>
        <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
          {loading && results.length === 0 ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-16 w-full rounded-lg" />
              ))}
            </div>
          ) : error ? (
            <p className="p-3 text-sm text-destructive">{error}</p>
          ) : results.length === 0 ? (
            <p className="p-4 text-center text-sm text-muted-foreground">
              No stays found. Create stays in Supply → Stays first.
            </p>
          ) : (
            results.map((stay) => {
              const added = selectedIds.includes(stay.id)
              return (
                <button
                  key={stay.id}
                  type="button"
                  disabled={added}
                  onClick={() => {
                    onSelect({
                      type: 'stay',
                      stayId: stay.id,
                      name: stay.name,
                      destination: stay.destination,
                      location: stay.location,
                      starRating: stay.starRating,
                      typeName: stay.type?.name ?? '',
                    })
                    onOpenChange(false)
                  }}
                  className={cn(
                    'flex w-full items-start justify-between gap-3 rounded-lg border p-3 text-left transition-colors',
                    added ? 'cursor-default bg-muted/50 opacity-70' : 'hover:bg-muted',
                  )}
                >
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="block truncate text-sm font-medium">{stay.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {[stay.destination, stay.location].filter(Boolean).join(' · ') || '—'}
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary" className="font-normal">
                        {stay.type?.name ?? 'Stay'}
                      </Badge>
                      {stay.hotelCategory?.name ? (
                        <Badge variant="outline" className="font-normal">
                          {stay.hotelCategory.name}
                        </Badge>
                      ) : null}
                      <Badge variant="outline" className="font-normal">
                        {stay.starRating}★
                      </Badge>
                    </span>
                  </span>
                  {added ? (
                    <Badge variant="secondary" className="shrink-0">
                      Added
                    </Badge>
                  ) : (
                    <Plus className="mt-0.5 size-4 shrink-0 text-primary" />
                  )}
                </button>
              )
            })
          )}
          {loading && results.length > 0 ? (
            <p className="px-2 py-1 text-xs text-muted-foreground">Updating...</p>
          ) : null}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface StayManagerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  stays: ProductItineraryStayItem[]
  onChange: (stays: ProductItineraryStayItem[]) => void
}

export function StayManagerDialog({
  open,
  onOpenChange,
  stays,
  onChange,
}: StayManagerDialogProps) {
  const [pickerOpen, setPickerOpen] = useState(false)

  useEffect(() => {
    if (!open) setPickerOpen(false)
  }, [open])

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Stays</DialogTitle>
            <DialogDescription>
              Stays added for this day and tier. Use Add Stay to pick another stay from Supply.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {stays.length === 0 ? (
              <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                No stays added yet. Click Add Stay to choose a stay.
              </p>
            ) : (
              stays.map((stay) => (
                <div
                  key={stay.stayId}
                  className="flex items-center justify-between gap-3 rounded-lg border p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{stay.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[stay.destination, stay.location].filter(Boolean).join(' · ') || '—'}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() =>
                      onChange(stays.filter((item) => item.stayId !== stay.stayId))
                    }
                    aria-label={`Remove ${stay.name}`}
                  >
                    <X />
                  </Button>
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPickerOpen(true)}>
              <Plus />
              Add Stay
            </Button>
            <Button type="button" onClick={() => onOpenChange(false)}>
              <Check />
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <StayPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        selectedIds={stays.map((stay) => stay.stayId)}
        onSelect={(stay) => onChange([...stays, stay])}
      />
    </>
  )
}
