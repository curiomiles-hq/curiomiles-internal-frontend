import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Plus, Route } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { errorMessage } from '../api/client'
import { listTrips } from '../api/endpoints'
import type { TripLifecycle } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { PERMISSIONS } from '../auth/permissions'
import { Badge } from '../components/ui/Badge'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { Pagination } from '../components/ui/Pagination'
import { SearchInput } from '../components/ui/SearchInput'
import { Spinner } from '../components/ui/Spinner'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { formatDateTime } from '../utils/format'
import {
  TRIP_DEPARTURE_MODE_LABELS,
  TRIP_LIFECYCLE_LABELS,
  TRIP_TYPE_LABELS,
  TRIP_VISIBILITY_LABELS,
} from '../utils/trips'

const LIFECYCLE_TONES: Record<TripLifecycle, 'neutral' | 'warning' | 'success'> = {
  draft: 'neutral',
  in_review: 'warning',
  published: 'success',
}

const LIFECYCLE_OPTIONS: TripLifecycle[] = ['draft', 'in_review', 'published']

export function TripCataloguePage() {
  const { can } = useAuth()
  const canManage = can(PERMISSIONS.TRIPS_MANAGE)
  const [search, setSearch] = useState('')
  const [lifecycle, setLifecycle] = useState<TripLifecycle | ''>('')
  const [page, setPage] = useState(1)
  const debouncedSearch = useDebouncedValue(search, 300)

  const tripsQuery = useQuery({
    queryKey: ['trips', debouncedSearch, lifecycle, page],
    queryFn: () =>
      listTrips({
        q: debouncedSearch || undefined,
        lifecycle: lifecycle || undefined,
        page,
        limit: 20,
      }),
    placeholderData: keepPreviousData,
  })

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Trips"
        title="Trip Catalogue"
        description="Build and manage trip products, destinations, itineraries, and commercial inclusions."
        actions={
          canManage ? (
            <Link to="/trips/new" className="btn btn-primary btn-md">
              <Plus size={16} />
              New trip
            </Link>
          ) : null
        }
      />

      <section className="panel">
        <div className="table-toolbar">
          <SearchInput
            placeholder="Search trips, codes, or destinations…"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            aria-label="Search trips"
          />
          <div className="toolbar-filters">
            <select
              className="select toolbar-select"
              value={lifecycle}
              onChange={(event) => {
                setLifecycle(event.target.value as TripLifecycle | '')
                setPage(1)
              }}
              aria-label="Filter trips by lifecycle"
            >
              <option value="">All lifecycles</option>
              {LIFECYCLE_OPTIONS.map((value) => (
                <option value={value} key={value}>
                  {TRIP_LIFECYCLE_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {tripsQuery.isError ? (
          <div className="form-alert">{errorMessage(tripsQuery.error)}</div>
        ) : null}

        {tripsQuery.isLoading ? (
          <div className="panel-loading">
            <Spinner />
          </div>
        ) : tripsQuery.data?.data.length ? (
          <>
            <div className="table-wrap">
              <table className="data-table trip-table">
                <thead>
                  <tr>
                    <th>Trip</th>
                    <th>Product ID</th>
                    <th>Type / code</th>
                    <th>Destinations</th>
                    <th>Visibility</th>
                    <th>Lifecycle</th>
                    <th>Updated</th>
                    <th className="align-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {tripsQuery.data.data.map((trip) => {
                    const primaryDestination = trip.destinations.find(
                      (destination) => destination.isPrimary,
                    )
                    const coverImage =
                      trip.heroMedia.desktopImageUrl || trip.heroMedia.mobileImageUrl
                    return (
                      <tr key={trip.productId}>
                        <td>
                          <div className="trip-table-name">
                            <span className="trip-table-thumb">
                              <Route size={15} />
                              {coverImage ? (
                                <img
                                  className="trip-table-thumb-image"
                                  src={coverImage}
                                  alt=""
                                  onError={(event) => {
                                    event.currentTarget.style.display = 'none'
                                  }}
                                />
                              ) : null}
                            </span>
                            <div className="trip-table-title">
                              <strong>{trip.title}</strong>
                              <span>/{trip.slug}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <code className="trip-product-id" title={trip.productId}>
                            {trip.productId}
                          </code>
                        </td>
                        <td>
                          <div className="trip-table-meta">
                            <span>{TRIP_TYPE_LABELS[trip.tripType]}</span>
                            <code>{trip.tripCode || 'No trip code'}</code>
                            <small>{TRIP_DEPARTURE_MODE_LABELS[trip.departureMode]}</small>
                          </div>
                        </td>
                        <td>
                          {trip.destinations.length ? (
                            <div className="trip-table-meta">
                              <span>{primaryDestination?.name ?? 'No primary destination'}</span>
                              <small>
                                {trip.destinations.length}{' '}
                                {trip.destinations.length === 1 ? 'destination' : 'destinations'}
                              </small>
                            </div>
                          ) : (
                            <span className="muted">Not set</span>
                          )}
                        </td>
                        <td>
                          <Badge tone={trip.visibility === 'public' ? 'info' : 'neutral'}>
                            {TRIP_VISIBILITY_LABELS[trip.visibility]}
                          </Badge>
                        </td>
                        <td>
                          <Badge tone={LIFECYCLE_TONES[trip.lifecycle]}>
                            {TRIP_LIFECYCLE_LABELS[trip.lifecycle]}
                          </Badge>
                        </td>
                        <td>
                          <span className="table-date">{formatDateTime(trip.updatedAt)}</span>
                        </td>
                        <td className="align-right">
                          {canManage ? (
                            <Link
                              to={`/trips/${trip.productId}`}
                              className="btn btn-secondary btn-sm"
                            >
                              Open
                            </Link>
                          ) : (
                            <span className="muted">Read only</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <Pagination meta={{ ...tripsQuery.data.meta, page }} onPageChange={setPage} />
          </>
        ) : (
          <EmptyState
            icon={<Route size={22} />}
            title="No trips yet"
            description="Create the first trip product to start building the catalogue."
          />
        )}
      </section>
    </div>
  )
}
