import { useQuery } from '@tanstack/react-query'
import { Plus, Route, X } from 'lucide-react'
import { useState } from 'react'

import { listTrips } from '../../api/endpoints'
import type { Trip } from '../../api/types'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { Button } from '../ui/Button'
import { SearchInput } from '../ui/SearchInput'
import { Spinner } from '../ui/Spinner'

export function TripPicker({
  selected,
  onSelect,
  label = 'Map to trip',
}: {
  selected: Trip | null
  onSelect: (trip: Trip | null) => void
  label?: string
}) {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 300)
  const tripsQuery = useQuery({
    queryKey: ['trips', 'booking-picker', debouncedSearch],
    queryFn: () => listTrips({ q: debouncedSearch, page: 1, limit: 8 }),
    enabled: debouncedSearch.trim().length >= 2,
  })

  return (
    <div className="service-destination-field">
      <span className="field-label">{label}</span>

      {selected ? (
        <div className="service-destination-chip">
          <Route size={13} />
          <span>
            {selected.title}
            {selected.tripCode ? ` · ${selected.tripCode}` : ''}
          </span>
          <button
            type="button"
            className="icon-button"
            aria-label="Remove mapped trip"
            onClick={() => onSelect(null)}
          >
            <X size={13} />
          </button>
        </div>
      ) : null}

      <SearchInput
        placeholder="Search the trip catalogue…"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        aria-label="Search trips to map this booking"
      />

      {debouncedSearch.trim().length >= 2 ? (
        <div className="trip-city-results">
          {tripsQuery.isFetching ? (
            <div className="trip-city-result-state">
              <Spinner size="sm" label="Searching trips" /> Searching trips…
            </div>
          ) : tripsQuery.data?.data.length ? (
            tripsQuery.data.data.map((trip) => (
              <article className="trip-city-result" key={trip.productId}>
                <span className="trip-city-pin">
                  <Route size={14} />
                </span>
                <div>
                  <strong>{trip.title}</strong>
                  <span>
                    {trip.tripCode ?? 'No trip code'} · {trip.durationDays} days
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Plus size={12} />}
                  onClick={() => {
                    onSelect(trip)
                    setSearch('')
                  }}
                >
                  Map
                </Button>
              </article>
            ))
          ) : (
            <div className="trip-city-result-state">No trips match.</div>
          )}
        </div>
      ) : null}
    </div>
  )
}
