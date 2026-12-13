import { useQuery } from '@tanstack/react-query'
import { MapPin, Plus, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'

import { errorMessage } from '../../api/client'
import { listAllCountries, listAllRegions, listCities } from '../../api/endpoints'
import type { TripDestination } from '../../api/types'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { SearchInput } from '../ui/SearchInput'
import { Spinner } from '../ui/Spinner'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'

interface DestinationStepProps {
  destinations: TripDestination[]
  startDestinationId: string
  endDestinationId: string
  startPoint: string
  endPoint: string
  errors: Record<string, string>
  onAdd: (destination: TripDestination) => void
  onRemove: (cityId: string) => void
  onPrimary: (cityId: string) => void
  onStartDestination: (cityId: string) => void
  onEndDestination: (cityId: string) => void
  onStartPoint: (value: string) => void
  onEndPoint: (value: string) => void
}

export function DestinationStep({
  destinations,
  startDestinationId,
  endDestinationId,
  startPoint,
  endPoint,
  errors,
  onAdd,
  onRemove,
  onPrimary,
  onStartDestination,
  onEndDestination,
  onStartPoint,
  onEndPoint,
}: DestinationStepProps) {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 300)
  const selectedIds = new Set(destinations.map((destination) => destination.cityId))

  const countriesQuery = useQuery({
    queryKey: ['trips', 'destination-countries'],
    queryFn: listAllCountries,
    staleTime: 300_000,
  })
  const regionsQuery = useQuery({
    queryKey: ['trips', 'destination-regions'],
    queryFn: () => listAllRegions(),
    staleTime: 300_000,
  })
  const cityQuery = useQuery({
    queryKey: ['trips', 'destination-search', debouncedSearch],
    queryFn: () => listCities({ q: debouncedSearch, limit: 8 }),
    enabled: debouncedSearch.trim().length >= 2,
  })

  const countryNames = useMemo(
    () => new Map((countriesQuery.data ?? []).map((country) => [country.id, country.name])),
    [countriesQuery.data],
  )
  const regionNames = useMemo(
    () => new Map((regionsQuery.data ?? []).map((region) => [region.id, region.name])),
    [regionsQuery.data],
  )

  const addCity = (city: {
    id: string
    name: string
    country: string
    region: string
  }) => {
    onAdd({
      cityId: city.id,
      name: city.name,
      countryId: city.country,
      countryName: countryNames.get(city.country) ?? city.country,
      regionId: city.region,
      regionName: regionNames.get(city.region) ?? city.region,
      isPrimary: destinations.length === 0,
    })
    setSearch('')
  }

  return (
    <div className="trip-step-stack">
      <div className="trip-destination-search">
        <div>
          <h3>Destinations from DMS</h3>
          <p>Search the destination catalogue and add every city this trip visits.</p>
        </div>
        <SearchInput
          placeholder="Search cities by name…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search destinations"
        />
        {errors.destinations ? <p className="field-error">{errors.destinations}</p> : null}

        {debouncedSearch.trim().length >= 2 ? (
          <div className="trip-city-results">
            {cityQuery.isFetching ? (
              <div className="trip-city-result-state">
                <Spinner size="sm" label="Searching destinations" /> Searching destinations…
              </div>
            ) : cityQuery.isError ? (
              <div className="form-alert">{errorMessage(cityQuery.error)}</div>
            ) : cityQuery.data?.data.length ? (
              cityQuery.data.data.map((city) => (
                <article className="trip-city-result" key={city.id}>
                  <span className="trip-city-pin">
                    <MapPin size={14} />
                  </span>
                  <div>
                    <strong>{city.name}</strong>
                    <span>
                      {countryNames.get(city.country) ?? city.country}
                      {city.admin1 ? ` · ${city.admin1}` : ''}
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Plus size={12} />}
                    disabled={selectedIds.has(city.id)}
                    onClick={() => addCity(city)}
                  >
                    {selectedIds.has(city.id) ? 'Added' : 'Add'}
                  </Button>
                </article>
              ))
            ) : (
              <div className="trip-city-result-state">
                <Search size={14} />
                No destinations match “{debouncedSearch}”.
              </div>
            )}
          </div>
        ) : (
          <div className="trip-city-result-state">
            <Search size={14} />
            Type at least two characters to search the DMS catalogue.
          </div>
        )}
      </div>

      <div>
        <h3>Selected destinations</h3>
        <p className="trip-step-copy">
          Mark one destination as primary, then choose where the trip starts and ends.
        </p>
        {destinations.length ? (
          <div className="trip-selected-destinations">
            {destinations.map((destination) => (
              <article
                className={`trip-selected-destination${destination.isPrimary ? ' is-primary' : ''}`}
                key={destination.cityId}
              >
                <span className="trip-city-pin">
                  <MapPin size={15} />
                </span>
                <div className="trip-selected-destination-copy">
                  <strong>{destination.name}</strong>
                  <span>
                    {destination.countryName}
                    {destination.regionName ? ` · ${destination.regionName}` : ''}
                  </span>
                </div>
                <label className="trip-primary-choice">
                  <input
                    type="radio"
                    name="primary-destination"
                    checked={destination.isPrimary}
                    onChange={() => onPrimary(destination.cityId)}
                  />
                  Primary
                </label>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Remove ${destination.name}`}
                  onClick={() => onRemove(destination.cityId)}
                >
                  <X size={15} />
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="trip-empty-inline">
            No destinations added yet. Search above to add a city.
          </div>
        )}
      </div>

      <div className="form-grid two-columns">
        <Field
          label="Start destination"
          htmlFor="trip-start-destination"
          error={errors.startDestinationId}
        >
          <select
            id="trip-start-destination"
            className="select"
            value={startDestinationId}
            onChange={(event) => onStartDestination(event.target.value)}
            disabled={destinations.length === 0}
          >
            <option value="">Select start destination</option>
            {destinations.map((destination) => (
              <option value={destination.cityId} key={destination.cityId}>
                {destination.name}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="End destination"
          htmlFor="trip-end-destination"
          error={errors.endDestinationId}
        >
          <select
            id="trip-end-destination"
            className="select"
            value={endDestinationId}
            onChange={(event) => onEndDestination(event.target.value)}
            disabled={destinations.length === 0}
          >
            <option value="">Select end destination</option>
            {destinations.map((destination) => (
              <option value={destination.cityId} key={destination.cityId}>
                {destination.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="form-grid two-columns">
        <Field label="Start point" htmlFor="trip-start-point">
          <input
            id="trip-start-point"
            className="input"
            placeholder="e.g. Delhi Airport / Home pickup"
            value={startPoint}
            onChange={(event) => onStartPoint(event.target.value)}
          />
        </Field>
        <Field label="End point" htmlFor="trip-end-point">
          <input
            id="trip-end-point"
            className="input"
            placeholder="e.g. Paris CDG / City drop"
            value={endPoint}
            onChange={(event) => onEndPoint(event.target.value)}
          />
        </Field>
      </div>
    </div>
  )
}
