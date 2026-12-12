import { zodResolver } from '@hookform/resolvers/zod'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Eye,
  Globe2,
  List as ListIcon,
  Lock,
  Map as MapIcon,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { errorMessage } from '../api/client'
import {
  createCity,
  deleteCity,
  getCity,
  listAllCountries,
  listAllRegions,
  listCities,
  updateCity,
} from '../api/endpoints'
import type { City, Country, Currency, Region } from '../api/types'
import { DestinationMap } from '../components/destinations/DestinationMap'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { Field } from '../components/ui/Field'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { Pagination } from '../components/ui/Pagination'
import { SearchInput } from '../components/ui/SearchInput'
import { Spinner } from '../components/ui/Spinner'
import { useToast } from '../components/ui/Toast'

type DestinationView = 'catalogue' | 'map'

const coordinateField = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .refine((value) => {
      const coordinate = Number(value)
      return Number.isFinite(coordinate) && coordinate >= min && coordinate <= max
    }, `${label} must be between ${min} and ${max}.`)

const citySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
  country: z.string().min(1, 'Choose a country.'),
  admin1: z.string().trim().max(150).optional(),
  admin2: z.string().trim().max(150).optional(),
  lat: coordinateField(-90, 90, 'Latitude'),
  lng: coordinateField(-180, 180, 'Longitude'),
})

type CityFormValues = z.infer<typeof citySchema>

export function DestinationsPage() {
  const { pushToast } = useToast()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [regionFilter, setRegionFilter] = useState('')
  const [countryFilter, setCountryFilter] = useState('')
  const [page, setPage] = useState(1)
  const [view, setView] = useState<DestinationView>('catalogue')
  const [previewId, setPreviewId] = useState<string | null>(null)
  const [detailsCity, setDetailsCity] = useState<City | null>(null)
  const [editing, setEditing] = useState<City | 'create' | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<City | null>(null)
  const debouncedSearch = useDebouncedValue(search, 300)
  const isMapView = view === 'map'

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, regionFilter, countryFilter])

  const countriesQuery = useQuery({
    queryKey: ['countries', 'all'],
    queryFn: listAllCountries,
    staleTime: 5 * 60_000,
  })

  const regionsQuery = useQuery({
    queryKey: ['regions', 'all'],
    queryFn: () => listAllRegions(),
    staleTime: 10 * 60_000,
  })

  const countryMap = new Map((countriesQuery.data ?? []).map((country) => [country.id, country]))
  const allRegions = regionsQuery.data ?? []
  const regionMap = new Map(allRegions.map((region) => [region.id, region]))
  const continents = allRegions.filter((region) => region.type === 'continent')

  const citiesQuery = useQuery({
    queryKey: [
      'cities',
      view,
      debouncedSearch,
      regionFilter,
      countryFilter,
      isMapView ? 1 : page,
    ],
    queryFn: () =>
      listCities({
        q: debouncedSearch || undefined,
        region: regionFilter || undefined,
        country: countryFilter || undefined,
        page: isMapView ? 1 : page,
        limit: isMapView ? 100 : 20,
      }),
    placeholderData: keepPreviousData,
  })

  const regionCountsQuery = useQuery({
    queryKey: [
      'cities',
      'region-counts',
      continents.map((region) => region.id).join(','),
      debouncedSearch,
      countryFilter,
    ],
    queryFn: async () => {
      const counts = await Promise.all(
        continents.map(async (region) => {
          const result = await listCities({
            q: debouncedSearch || undefined,
            country: countryFilter || undefined,
            region: region.id,
            page: 1,
            limit: 1,
          })
          return [region.id, result.meta.total] as const
        }),
      )
      return Object.fromEntries(counts) as Record<string, number>
    },
    enabled: isMapView && continents.length > 0,
    staleTime: 30_000,
  })

  const mapCities = citiesQuery.data?.data ?? []
  const previewCity = mapCities.find((city) => city.id === previewId) ?? null
  const previewDetailQuery = useQuery({
    queryKey: ['city', previewCity?.id],
    queryFn: () => getCity(previewCity?.id as string),
    enabled: Boolean(previewCity),
    staleTime: 5 * 60_000,
  })
  const totalRegionCount = regionCountsQuery.data
    ? Object.values(regionCountsQuery.data).reduce((sum, count) => sum + count, 0)
    : undefined
  const activeRegionName = regionFilter
    ? (regionMap.get(regionFilter)?.name ?? regionFilter)
    : 'All regions'

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCity(id),
    onSuccess: (_data, deletedId) => {
      pushToast('Custom city deleted.')
      setDeleteTarget(null)
      setPreviewId((current) => (current === deletedId ? null : current))
      void queryClient.invalidateQueries({ queryKey: ['cities'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (error) => pushToast(errorMessage(error), 'error'),
  })

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Travel"
        title="Destination Management System"
        description="Browse every city in the geographic dataset, inspect its country, region, currency hierarchy, and coordinates, or add a custom destination."
        actions={
          <>
            <div className="view-switch" aria-label="Destination view">
              <button
                type="button"
                className={`view-switch-btn${view === 'catalogue' ? ' is-active' : ''}`}
                aria-pressed={view === 'catalogue'}
                onClick={() => setView('catalogue')}
              >
                <ListIcon size={14} />
                Catalogue
              </button>
              <button
                type="button"
                className={`view-switch-btn${view === 'map' ? ' is-active' : ''}`}
                aria-pressed={view === 'map'}
                onClick={() => setView('map')}
              >
                <MapIcon size={14} />
                Map explorer
              </button>
            </div>
            <Button
              variant="primary"
              icon={<Plus size={16} />}
              onClick={() => setEditing('create')}
            >
              New destination
            </Button>
          </>
        }
      />

      <section className={`panel${isMapView ? ' destinations-map-panel' : ''}`}>
        <div className="table-toolbar">
          <SearchInput
            placeholder="Search cities…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="toolbar-filters">
            <select
              className="select toolbar-select"
              value={regionFilter}
              onChange={(event) => setRegionFilter(event.target.value)}
              aria-label="Filter by region"
            >
              <option value="">All regions</option>
              {continents.map((region) => (
                <option key={region.id} value={region.id}>
                  {region.name}
                </option>
              ))}
            </select>
            <select
              className="select toolbar-select"
              value={countryFilter}
              onChange={(event) => setCountryFilter(event.target.value)}
              aria-label="Filter by country"
            >
              <option value="">All countries</option>
              {(countriesQuery.data ?? []).map((country) => (
                <option key={country.id} value={country.id}>
                  {country.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {citiesQuery.isError ? (
          <div className="form-alert">{errorMessage(citiesQuery.error)}</div>
        ) : null}

        {view === 'catalogue' ? (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>City</th>
                    <th>Country / region</th>
                    <th>Source</th>
                    <th>Coordinates</th>
                    <th className="align-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {citiesQuery.isLoading ? (
                    <tr>
                      <td colSpan={5}>
                        <div className="table-loading">
                          <Spinner />
                        </div>
                      </td>
                    </tr>
                  ) : citiesQuery.data?.data.length ? (
                    citiesQuery.data.data.map((city) => (
                      <tr key={city.id}>
                        <td>
                          <div className="entity-cell">
                            <span className="entity-icon">
                              <MapPin size={16} />
                            </span>
                            <div>
                              <button
                                type="button"
                                className="entity-name-button"
                                onClick={() => setDetailsCity(city)}
                              >
                                {city.name}
                              </button>
                              <code>{city.admin1 ?? city.id}</code>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="stacked-cell">
                            <span>
                              {countryMap.get(city.country)?.name ?? city.country}
                            </span>
                            <span className="muted">{regionLabel(city, regionMap)}</span>
                          </div>
                        </td>
                        <td>
                          <Badge tone={city.source === 'custom' ? 'accent' : 'neutral'}>
                            {city.source === 'custom' ? 'Custom' : 'Reference'}
                          </Badge>
                        </td>
                        <td>
                          <code className="coordinate-code">
                            {city.lat.toFixed(3)}, {city.lng.toFixed(3)}
                          </code>
                        </td>
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="icon-button"
                              onClick={() => setDetailsCity(city)}
                              aria-label={`View details for ${city.name}`}
                              title="View details"
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-button"
                              onClick={() => {
                                setPreviewId(city.id)
                                setView('map')
                              }}
                              aria-label={`Preview ${city.name} on the map`}
                              title="Preview on map"
                            >
                              <MapIcon size={15} />
                            </button>
                            {city.source === 'custom' ? (
                              <>
                                <button
                                  type="button"
                                  className="icon-button"
                                  onClick={() => setEditing(city)}
                                  aria-label={`Edit ${city.name}`}
                                  title="Edit custom city"
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="icon-button icon-button-danger"
                                  onClick={() => setDeleteTarget(city)}
                                  aria-label={`Delete ${city.name}`}
                                  title="Delete custom city"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </>
                            ) : (
                              <span className="locked-hint">
                                <Lock size={12} />
                                Read-only
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5}>
                        <EmptyState
                          icon={<MapPin size={22} />}
                          title="No cities found"
                          description="Search by city name or adjust the region and country filters."
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {citiesQuery.data ? (
              <Pagination meta={citiesQuery.data.meta} onPageChange={setPage} />
            ) : null}
          </>
        ) : (
          <div className="map-explorer">
            <div className="region-strip" aria-label="Browse destinations by region">
              <button
                type="button"
                className={`region-card${regionFilter === '' ? ' is-active' : ''}`}
                aria-pressed={regionFilter === ''}
                onClick={() => setRegionFilter('')}
              >
                <span className="region-card-code">
                  <Globe2 size={15} />
                </span>
                <span className="region-card-copy">
                  <strong>All regions</strong>
                  <small>
                    {cityCountText(totalRegionCount, regionCountsQuery.isError)}
                  </small>
                </span>
              </button>
              {continents.map((region) => (
                <RegionCard
                  key={region.id}
                  region={region}
                  active={regionFilter === region.id}
                  count={regionCountsQuery.data?.[region.id]}
                  countsUnavailable={regionCountsQuery.isError}
                  onSelect={() =>
                    setRegionFilter((current) => (current === region.id ? '' : region.id))
                  }
                />
              ))}
              {regionsQuery.isLoading ? (
                <div className="region-strip-loading">
                  <Spinner size="sm" />
                  Loading regions…
                </div>
              ) : null}
              {regionsQuery.isError ? (
                <div className="region-strip-loading region-strip-error">
                  Regions unavailable
                </div>
              ) : null}
            </div>

            <div className="map-explorer-grid">
              <div className="destination-map-frame">
                <DestinationMap
                  cities={mapCities}
                  activeId={previewCity?.id ?? null}
                  onSelect={setPreviewId}
                />

                <div className="map-summary">
                  <span className="map-summary-icon">
                    <Globe2 size={15} />
                  </span>
                  <div>
                    <strong>{activeRegionName}</strong>
                    <span>
                      {cityCountText(citiesQuery.data?.meta.total)}
                      {citiesQuery.isFetching ? ' · updating…' : ''}
                    </span>
                  </div>
                </div>

                {citiesQuery.isLoading ? (
                  <div className="map-center-state">
                    <Spinner />
                    <span>Loading cities…</span>
                  </div>
                ) : null}

                {!citiesQuery.isLoading && mapCities.length === 0 ? (
                  <div className="map-center-state">
                    <MapPin size={20} />
                    <span>No cities match these filters.</span>
                  </div>
                ) : null}

                {previewCity ? (
                  <MapPreviewCard
                    city={previewCity}
                    countryName={countryMap.get(previewCity.country)?.name ?? previewCity.country}
                    regionName={regionMap.get(previewCity.region)?.name ?? previewCity.region}
                    currencies={previewDetailQuery.data?.currencies ?? []}
                    currenciesLoading={previewDetailQuery.isLoading}
                    onClose={() => setPreviewId(null)}
                    onDetails={() => setDetailsCity(previewCity)}
                    onEdit={() => setEditing(previewCity)}
                  />
                ) : (
                  <div className="map-selection-hint">
                    <MapPin size={15} />
                    Select a pin or city to preview it.
                  </div>
                )}
              </div>

              <aside className="map-list-card" aria-label="Cities on the map">
                <div className="map-list-heading">
                  <div>
                    <span className="map-list-eyebrow">Showing on map</span>
                    <strong>{activeRegionName}</strong>
                  </div>
                  <Badge tone="accent">
                    {(citiesQuery.data?.meta.total ?? 0).toLocaleString()}
                  </Badge>
                </div>

                <div className="map-list-scroll">
                  {citiesQuery.isLoading ? (
                    <div className="map-list-state">
                      <Spinner size="sm" />
                      Loading cities…
                    </div>
                  ) : mapCities.length ? (
                    mapCities.map((city) => (
                      <button
                        type="button"
                        key={city.id}
                        className={`map-list-item${
                          city.id === previewCity?.id ? ' is-active' : ''
                        }`}
                        aria-pressed={city.id === previewCity?.id}
                        onClick={() => setPreviewId(city.id)}
                      >
                        <span className="map-list-icon">
                          <MapPin size={15} />
                        </span>
                        <span className="map-list-copy">
                          <strong>{city.name}</strong>
                          <small>
                            {countryMap.get(city.country)?.name ?? city.country}
                            {regionMap.get(city.region)
                              ? ` · ${regionMap.get(city.region)?.name}`
                              : ''}
                          </small>
                        </span>
                        {city.source === 'custom' ? <Badge tone="accent">Custom</Badge> : null}
                      </button>
                    ))
                  ) : (
                    <div className="map-list-state">
                      <MapPin size={18} />
                      No cities match these filters.
                    </div>
                  )}
                </div>

                {citiesQuery.data &&
                citiesQuery.data.meta.total > mapCities.length ? (
                  <p className="map-list-note">
                    Showing the first {mapCities.length} of{' '}
                    {citiesQuery.data.meta.total.toLocaleString()} matches. Choose a region,
                    country, or search to narrow the map.
                  </p>
                ) : null}
              </aside>
            </div>
          </div>
        )}
      </section>

      {editing ? (
        <DestinationFormModal
          city={editing === 'create' ? null : editing}
          countries={countriesQuery.data ?? []}
          regions={allRegions}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            void queryClient.invalidateQueries({ queryKey: ['cities'] })
            void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
          }}
        />
      ) : null}

      {detailsCity ? (
        <DestinationDetailsModal
          city={detailsCity}
          regions={allRegions}
          onClose={() => setDetailsCity(null)}
          onViewOnMap={() => {
            setPreviewId(detailsCity.id)
            setView('map')
            setDetailsCity(null)
          }}
          onEdit={
            detailsCity.source === 'custom'
              ? () => {
                  setDetailsCity(null)
                  setEditing(detailsCity)
                }
              : undefined
          }
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name ?? 'city'}?`}
        description="This custom city is removed permanently. Reference cities cannot be deleted."
        confirmLabel="Delete custom city"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) {
            deleteMutation.mutate(deleteTarget.id)
          }
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}

function cityCountText(count: number | undefined, unavailable = false): string {
  if (unavailable) {
    return 'Counts unavailable'
  }
  if (count === undefined) {
    return 'Counting…'
  }
  return `${count.toLocaleString()} ${count === 1 ? 'city' : 'cities'}`
}

function regionLabel(city: City, regionMap: Map<string, Region>): string {
  const regionName = regionMap.get(city.region)?.name ?? city.region
  if (!city.subregion) {
    return regionName
  }

  const subregionName = regionMap.get(city.subregion)?.name ?? city.subregion
  return subregionName === regionName ? regionName : `${regionName} · ${subregionName}`
}

function DestinationDetailsModal({
  city,
  regions,
  onClose,
  onViewOnMap,
  onEdit,
}: {
  city: City
  regions: Region[]
  onClose: () => void
  onViewOnMap: () => void
  onEdit?: () => void
}) {
  const detailQuery = useQuery({
    queryKey: ['city', city.id],
    queryFn: () => getCity(city.id),
    staleTime: 5 * 60_000,
  })
  const detail = detailQuery.data
  const regionMap = new Map(regions.map((region) => [region.id, region]))
  const subregionId = detail?.subregion ?? city.subregion
  const subregion = subregionId ? regionMap.get(subregionId) : undefined

  return (
    <Modal
      open
      size="xl"
      title={city.name}
      description="City destination details resolved from the geographic dataset."
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          {onEdit ? (
            <Button variant="secondary" onClick={onEdit}>
              Edit destination
            </Button>
          ) : null}
          <Button
            variant="primary"
            icon={<MapIcon size={15} />}
            onClick={onViewOnMap}
          >
            View on map
          </Button>
        </>
      }
    >
      <div className="destination-details">
        <div className="destination-details-info">
          {detailQuery.isError ? (
            <div className="form-alert">{errorMessage(detailQuery.error)}</div>
          ) : null}

          {detailQuery.isLoading ? (
            <div className="detail-loading">
              <Spinner />
              <span>Loading destination details…</span>
            </div>
          ) : detail ? (
            <>
              <div className="detail-grid">
                <DetailFact label="Kind">
                  <Badge tone="info">City</Badge>
                </DetailFact>
                <DetailFact label="Source">
                  <Badge tone={detail.source === 'custom' ? 'accent' : 'neutral'}>
                    {detail.source === 'custom' ? 'Custom' : 'Reference'}
                  </Badge>
                </DetailFact>
                <DetailFact label="Country">
                  {detail.country.name} <span className="muted">({detail.country.id})</span>
                </DetailFact>
                <DetailFact label="Region">
                  {detail.region.name} <span className="muted">({detail.region.id})</span>
                </DetailFact>
                <DetailFact label="Subregion">
                  {subregion ? (
                    <>
                      {subregion.name} <span className="muted">({subregion.id})</span>
                    </>
                  ) : (
                    <span className="muted">Not assigned</span>
                  )}
                </DetailFact>
                <DetailFact label="Coordinates">
                  <code>
                    {detail.lat.toFixed(5)}, {detail.lng.toFixed(5)}
                  </code>
                </DetailFact>
                <DetailFact label="State / province">
                  {detail.admin1 ?? <span className="muted">Not listed</span>}
                </DetailFact>
                <DetailFact label="County / district">
                  {detail.admin2 ?? <span className="muted">Not listed</span>}
                </DetailFact>
              </div>

              <div className="detail-currencies">
                <span className="detail-label">Currency hierarchy</span>
                <div className="currency-hierarchy">
                  <span className="currency-node">
                    <strong>{detail.country.name}</strong>
                    <small>Country · {detail.country.id}</small>
                  </span>
                  <span className="hierarchy-arrow" aria-hidden="true">
                    →
                  </span>
                  {detail.currencies.length ? (
                    detail.currencies.map((currency) => (
                      <span className="currency-node" key={currency.id}>
                        <strong>
                          {currency.symbol ? `${currency.symbol} ` : ''}
                          {currency.id}
                        </strong>
                        <small>{currency.name}</small>
                      </span>
                    ))
                  ) : (
                    <span className="currency-node is-empty">No currency recorded</span>
                  )}
                </div>
              </div>

              <div className="detail-id">
                <span className="detail-label">City record</span>
                <code>{detail.id}</code>
              </div>
            </>
          ) : null}
        </div>

        <div className="destination-details-map">
          <DestinationMap cities={[city]} activeId={city.id} onSelect={() => undefined} />
        </div>
      </div>
    </Modal>
  )
}

function DetailFact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="detail-fact">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{children}</span>
    </div>
  )
}

function RegionCard({
  region,
  active,
  count,
  countsUnavailable,
  onSelect,
}: {
  region: Region
  active: boolean
  count: number | undefined
  countsUnavailable: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      className={`region-card${active ? ' is-active' : ''}`}
      aria-pressed={active}
      onClick={onSelect}
    >
      <span className="region-card-code">{region.id}</span>
      <span className="region-card-copy">
        <strong>{region.name}</strong>
        <small>{cityCountText(count, countsUnavailable)}</small>
      </span>
    </button>
  )
}

function MapPreviewCard({
  city,
  countryName,
  regionName,
  currencies,
  currenciesLoading,
  onClose,
  onDetails,
  onEdit,
}: {
  city: City
  countryName: string
  regionName: string
  currencies: Currency[]
  currenciesLoading: boolean
  onClose: () => void
  onDetails: () => void
  onEdit: () => void
}) {
  return (
    <div className="map-preview-card">
      <div className="map-preview-head">
        <span className="map-preview-icon">
          <MapPin size={15} />
        </span>
        <Badge tone={city.source === 'custom' ? 'accent' : 'neutral'}>
          {city.source === 'custom' ? 'Custom city' : 'Reference city'}
        </Badge>
        <button
          type="button"
          className="icon-button map-preview-close"
          onClick={onClose}
          aria-label="Close destination preview"
          title="Close preview"
        >
          <X size={15} />
        </button>
      </div>

      <strong className="map-preview-title">{city.name}</strong>
      <p className="map-preview-location">
        {countryName}
        <span aria-hidden="true"> · </span>
        {regionName}
      </p>
      {city.admin1 || city.admin2 ? (
        <span className="map-preview-admin">
          {[city.admin1, city.admin2].filter(Boolean).join(' · ')}
        </span>
      ) : null}

      {currenciesLoading ? (
        <span className="map-preview-currency-row">Loading currencies…</span>
      ) : currencies.length ? (
        <div className="map-preview-currency-row">
          {currencies.slice(0, 3).map((currency) => (
            <span className="map-preview-currency" key={currency.id}>
              <strong>{currency.symbol || currency.id}</strong>
              {currency.id}
            </span>
          ))}
        </div>
      ) : (
        <span className="map-preview-currency-row">No currency listed</span>
      )}

      <div className="map-preview-footer">
        <code>
          {city.lat.toFixed(4)}, {city.lng.toFixed(4)}
        </code>
        <div className="map-preview-actions">
          <Button size="sm" variant="secondary" onClick={onDetails}>
            Details
          </Button>
          {city.source === 'custom' ? (
            <Button size="sm" variant="ghost" onClick={onEdit}>
              Edit
            </Button>
          ) : (
            <span className="locked-hint">
              <Lock size={12} />
              Reference
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function DestinationFormModal({
  city,
  countries,
  regions,
  onClose,
  onSaved,
}: {
  city: City | null
  countries: Country[]
  regions: Region[]
  onClose: () => void
  onSaved: () => void
}) {
  const { pushToast } = useToast()
  const regionMap = new Map(regions.map((region) => [region.id, region]))
  const countryMap = new Map(countries.map((country) => [country.id, country]))
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<CityFormValues>({
    resolver: zodResolver(citySchema),
    defaultValues: {
      name: city?.name ?? '',
      country: city?.country ?? '',
      admin1: city?.admin1 ?? '',
      admin2: city?.admin2 ?? '',
      lat: city ? String(city.lat) : '',
      lng: city ? String(city.lng) : '',
    },
  })

  useEffect(() => {
    reset({
      name: city?.name ?? '',
      country: city?.country ?? '',
      admin1: city?.admin1 ?? '',
      admin2: city?.admin2 ?? '',
      lat: city ? String(city.lat) : '',
      lng: city ? String(city.lng) : '',
    })
  }, [city, reset])

  const countryId = watch('country')
  const selectedCountry = countryMap.get(countryId)
  const selectedRegion = selectedCountry ? regionMap.get(selectedCountry.region) : undefined
  const selectedSubregion =
    selectedCountry?.subregion ? regionMap.get(selectedCountry.subregion) : undefined

  const mutation = useMutation({
    mutationFn: (values: CityFormValues) => {
      const payload = {
        name: values.name,
        country: values.country,
        admin1: values.admin1?.trim() || null,
        admin2: values.admin2?.trim() || null,
        lat: Number(values.lat),
        lng: Number(values.lng),
      }

      return city ? updateCity(city.id, payload) : createCity(payload)
    },
    onSuccess: () => {
      pushToast(city ? 'Custom city updated.' : 'Custom city added.')
      onSaved()
    },
    onError: (error) => pushToast(errorMessage(error), 'error'),
  })

  return (
    <Modal
      open
      size="lg"
      title={city ? `Edit ${city.name}` : 'New destination'}
      description={
        city
          ? 'Update this custom city. Reference cities remain read-only.'
          : 'Add a custom city to custom_cities. Region and subregion follow the selected country.'
      }
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="destination-form"
            variant="primary"
            loading={mutation.isPending}
          >
            {city ? 'Save changes' : 'Add destination'}
          </Button>
        </>
      }
    >
      <form
        id="destination-form"
        className="form-stack"
        onSubmit={handleSubmit((values) => mutation.mutate(values))}
      >
        {mutation.isError ? (
          <div className="form-alert">{errorMessage(mutation.error)}</div>
        ) : null}

        <div className="form-grid two-columns">
          <Field
            label="City name"
            htmlFor="destination-name"
            error={errors.name?.message}
            required
          >
            <input id="destination-name" className="input" {...register('name')} />
          </Field>
          <Field
            label="Country"
            htmlFor="destination-country"
            error={errors.country?.message}
            required
          >
            <select id="destination-country" className="select" {...register('country')}>
              <option value="">Choose a country</option>
              {countries.map((country) => (
                <option key={country.id} value={country.id}>
                  {country.name} ({country.id})
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field
          label="Region"
          htmlFor="destination-region"
          hint="Derived from the selected country and stored with the city."
        >
          <input
            id="destination-region"
            className="input"
            readOnly
            value={
              selectedRegion
                ? `${selectedRegion.name}${selectedSubregion ? ` · ${selectedSubregion.name}` : ''}`
                : 'Choose a country to resolve the region'
            }
          />
        </Field>

        <div className="form-grid two-columns">
          <Field label="State / province" htmlFor="destination-admin1" hint="Optional">
            <input id="destination-admin1" className="input" {...register('admin1')} />
          </Field>
          <Field label="County / district" htmlFor="destination-admin2" hint="Optional">
            <input id="destination-admin2" className="input" {...register('admin2')} />
          </Field>
        </div>

        <div className="form-grid two-columns">
          <Field
            label="Latitude"
            htmlFor="destination-lat"
            error={errors.lat?.message}
            required
          >
            <input
              id="destination-lat"
              className="input"
              inputMode="decimal"
              {...register('lat')}
            />
          </Field>
          <Field
            label="Longitude"
            htmlFor="destination-lng"
            error={errors.lng?.message}
            required
          >
            <input
              id="destination-lng"
              className="input"
              inputMode="decimal"
              {...register('lng')}
            />
          </Field>
        </div>

        <p className="form-note">
          The reference collections stay untouched. New destinations are written to{' '}
          <code>custom_cities</code> and appear alongside the imported reference cities.
        </p>
      </form>
    </Modal>
  )
}
