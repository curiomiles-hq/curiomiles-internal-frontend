import { Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { errorMessage } from '@/api/client'
import { listStayOptions, listStays, type StayListMeta } from '@/api/stays'
import { StayCard } from '@/components/supply/stay-card'
import { StayFilters } from '@/components/supply/stay-filters'
import { StayFormDialog } from '@/components/supply/stay-form-dialog'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import type { Stay, StayOptions } from './stay-data'
import {
  countActiveStayFilters,
  INITIAL_STAY_FILTERS,
  type StayFilterState,
} from './stay-filter-state'

const PAGE_SIZE_OPTIONS = [6, 9, 12, 24]

type DialogState = { mode: 'create' } | { mode: 'edit'; stay: Stay }

function visiblePages(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const pages = Array.from(
    new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]),
  )
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((left, right) => left - right)

  const result: Array<number | 'ellipsis'> = []
  let previous = 0
  for (const page of pages) {
    if (page - previous > 1) {
      result.push('ellipsis')
    }
    result.push(page)
    previous = page
  }
  return result
}

export function StaysPage() {
  const [filters, setFilters] = useState<StayFilterState>(INITIAL_STAY_FILTERS)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(9)
  const [stays, setStays] = useState<Stay[]>([])
  const [meta, setMeta] = useState<StayListMeta | null>(null)
  const [options, setOptions] = useState<StayOptions | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [dialog, setDialog] = useState<DialogState | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false

    const timer = window.setTimeout(() => {
      setLoading(true)
      setError(null)

      listStays(
        {
          page,
          limit,
          q: filters.query.trim() || undefined,
          destination: filters.destination !== 'all' ? filters.destination : undefined,
          location: filters.location !== 'all' ? filters.location : undefined,
          typeId: filters.type !== 'all' ? filters.type : undefined,
          hotelCategoryId: filters.category !== 'all' ? filters.category : undefined,
          starRating: filters.starRating !== 'all' ? Number(filters.starRating) : undefined,
          status: filters.status !== 'all' ? (filters.status as Stay['status']) : undefined,
          roomOptionIds: filters.roomOptions.length > 0 ? filters.roomOptions : undefined,
          amenityIds: filters.amenities.length > 0 ? filters.amenities : undefined,
        },
        controller.signal,
      )
        .then((result) => {
          if (cancelled) return
          setStays(result.data)
          setMeta(result.meta)
        })
        .catch((loadError: unknown) => {
          if (cancelled) return
          if (loadError instanceof DOMException && loadError.name === 'AbortError') {
            return
          }
          setError(errorMessage(loadError))
        })
        .finally(() => {
          if (!cancelled) {
            setLoading(false)
          }
        })
    }, 200)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [filters, limit, page, reloadToken])

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false

    listStayOptions(controller.signal)
      .then((result) => {
        if (!cancelled) {
          setOptions(result.data)
        }
      })
      .catch((loadError: unknown) => {
        if (cancelled) return
        if (loadError instanceof DOMException && loadError.name === 'AbortError') {
          return
        }
        setError(errorMessage(loadError))
      })

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [reloadToken])

  const destinationOptions = useMemo(
    () =>
      Array.from(new Set(meta?.facets.destinations ?? [])).sort((left, right) =>
        left.localeCompare(right),
      ),
    [meta],
  )

  const locationOptions = useMemo(
    () =>
      Array.from(new Set(meta?.facets.locations ?? [])).sort((left, right) =>
        left.localeCompare(right),
      ),
    [meta],
  )

  const total = meta?.total ?? 0
  const totalPages = meta?.totalPages ?? 0
  const startIndex = total === 0 ? 0 : (page - 1) * limit + 1
  const endIndex = Math.min(total, page * limit)
  const hasActiveFilters = countActiveStayFilters(filters) > 0

  const handleFiltersChange = (nextFilters: StayFilterState) => {
    setFilters(nextFilters)
    setPage(1)
  }

  const handleResetFilters = () => {
    setFilters(INITIAL_STAY_FILTERS)
    setPage(1)
  }

  const handleSaved = () => {
    if (dialog?.mode === 'create') {
      setPage(1)
    }
    setDialog(null)
    setReloadToken((token) => token + 1)
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Supply
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Stays</h1>
          <p className="text-sm text-muted-foreground">
            Browse and filter stay supply across destinations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">
            {total} {total === 1 ? 'stay' : 'stays'}
          </Badge>
          <Button
            type="button"
            disabled={!options}
            onClick={() => setDialog({ mode: 'create' })}
          >
            <Plus />
            Add stay
          </Button>
        </div>
      </div>

      <StayFilters
        filters={filters}
        destinations={destinationOptions}
        locations={locationOptions}
        types={options?.types ?? []}
        hotelCategories={options?.hotelCategories ?? []}
        roomOptions={options?.roomOptions ?? []}
        amenities={options?.amenities ?? []}
        onChange={handleFiltersChange}
        onReset={handleResetFilters}
      />

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not load stays</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-3">
            {error}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadToken((token) => token + 1)}
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {loading && stays.length === 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-96 w-full rounded-xl" />
          ))}
        </div>
      ) : stays.length > 0 ? (
        <div
          className={`grid gap-4 transition-opacity md:grid-cols-2 xl:grid-cols-3 ${
            loading ? 'opacity-60' : ''
          }`}
          aria-busy={loading}
        >
          {stays.map((stay) => (
            <StayCard
              key={stay.id}
              stay={stay}
              onEdit={options ? () => setDialog({ mode: 'edit', stay }) : undefined}
            />
          ))}
        </div>
      ) : !error ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-10 text-center">
          <p className="text-sm font-medium">
            {hasActiveFilters ? 'No stays match these filters' : 'No stays yet'}
          </p>
          <p className="text-sm text-muted-foreground">
            {hasActiveFilters
              ? 'Try adjusting or clearing the filters.'
              : 'Onboard the first stay to get started.'}
          </p>
          {hasActiveFilters ? (
            <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
              Clear filters
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={!options}
              onClick={() => setDialog({ mode: 'create' })}
            >
              <Plus />
              Add stay
            </Button>
          )}
        </div>
      ) : null}

      {total > 0 ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Showing {startIndex}–{endIndex} of {total} {total === 1 ? 'stay' : 'stays'}
            {totalPages > 1 ? ` · Page ${page} of ${totalPages}` : ''}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Rows</span>
              <Select
                value={String(limit)}
                onValueChange={(value) => {
                  setLimit(Number(value))
                  setPage(1)
                }}
              >
                <SelectTrigger className="w-20" aria-label="Rows per page">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {totalPages > 1 ? (
              <Pagination className="mx-0 w-auto justify-start sm:justify-end">
                <PaginationContent className="flex-wrap">
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(event) => {
                        event.preventDefault()
                        if (page > 1) setPage(page - 1)
                      }}
                      aria-disabled={page <= 1}
                      className={page <= 1 ? 'pointer-events-none opacity-50' : undefined}
                    />
                  </PaginationItem>
                  {visiblePages(page, totalPages).map((entry, index) =>
                    entry === 'ellipsis' ? (
                      <PaginationItem key={`ellipsis-${index}`}>
                        <PaginationEllipsis />
                      </PaginationItem>
                    ) : (
                      <PaginationItem key={entry}>
                        <PaginationLink
                          href="#"
                          isActive={entry === page}
                          onClick={(event) => {
                            event.preventDefault()
                            setPage(entry)
                          }}
                        >
                          {entry}
                        </PaginationLink>
                      </PaginationItem>
                    ),
                  )}
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(event) => {
                        event.preventDefault()
                        if (page < totalPages) setPage(page + 1)
                      }}
                      aria-disabled={page >= totalPages}
                      className={
                        page >= totalPages ? 'pointer-events-none opacity-50' : undefined
                      }
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            ) : null}
          </div>
        </div>
      ) : null}

      {dialog && options ? (
        <StayFormDialog
          key={dialog.mode === 'edit' ? dialog.stay.id : 'create'}
          open
          onOpenChange={(open) => {
            if (!open) setDialog(null)
          }}
          stay={dialog.mode === 'edit' ? dialog.stay : null}
          options={options}
          destinationOptions={destinationOptions}
          onSaved={handleSaved}
        />
      ) : null}
    </div>
  )
}
