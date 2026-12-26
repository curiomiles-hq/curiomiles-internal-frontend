import { useMemo, useState } from 'react'

import { StayCard } from '@/components/supply/stay-card'
import { StayFilters } from '@/components/supply/stay-filters'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { STAYS, type Stay } from './stay-data'
import {
  countActiveStayFilters,
  INITIAL_STAY_FILTERS,
  type StayFilterState,
} from './stay-filter-state'

function filterStays(stays: Stay[], filters: StayFilterState): Stay[] {
  const query = filters.query.trim().toLowerCase()

  return stays.filter((stay) => {
    if (query && !stay.name.toLowerCase().includes(query)) {
      return false
    }
    if (filters.destination !== 'all' && stay.destination !== filters.destination) {
      return false
    }
    if (filters.type !== 'all' && stay.type !== filters.type) {
      return false
    }
    if (filters.category !== 'all' && stay.hotelCategory !== filters.category) {
      return false
    }
    if (filters.starRating !== 'all' && stay.starRating !== Number(filters.starRating)) {
      return false
    }
    if (filters.status !== 'all' && stay.status !== filters.status) {
      return false
    }
    if (
      filters.roomOptions.length > 0 &&
      !filters.roomOptions.some((option) => stay.roomOptions.includes(option))
    ) {
      return false
    }
    if (
      filters.amenities.length > 0 &&
      !filters.amenities.some((amenity) => stay.amenities.includes(amenity))
    ) {
      return false
    }
    return true
  })
}

export function StaysPage() {
  const [filters, setFilters] = useState<StayFilterState>(INITIAL_STAY_FILTERS)

  const filteredStays = useMemo(() => filterStays(STAYS, filters), [filters])
  const hasActiveFilters = countActiveStayFilters(filters) > 0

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
        <Badge variant="secondary" className="w-fit">
          {filteredStays.length} of {STAYS.length} stays
        </Badge>
      </div>

      <StayFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_STAY_FILTERS)}
      />

      {filteredStays.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredStays.map((stay) => (
            <StayCard key={stay.id} stay={stay} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-10 text-center">
          <p className="text-sm font-medium">No stays match these filters</p>
          <p className="text-sm text-muted-foreground">
            Try adjusting or clearing the filters.
          </p>
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFilters(INITIAL_STAY_FILTERS)}
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      )}
    </div>
  )
}
