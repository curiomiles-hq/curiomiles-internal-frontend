import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BedDouble, Bus, CalendarDays, Pencil, Plus, Route, Save, Trash2, X } from 'lucide-react'
import { useState } from 'react'

import { errorMessage } from '../api/client'
import {
  createTripBatch,
  deleteTripBatch,
  getTripCosting,
  listServiceInventory,
  listTripBatches,
  listTrips,
  replicateTripCosting,
  updateTripBatch,
  updateTripCosting,
} from '../api/endpoints'
import type {
  AccommodationSharing,
  CreateTripBatchInput,
  ServiceInventory,
  Trip,
  TripBatch,
  TripCostingLine,
  TripLifecycle,
} from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { PERMISSIONS } from '../auth/permissions'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Field } from '../components/ui/Field'
import { PageHeader } from '../components/ui/PageHeader'
import { Pagination } from '../components/ui/Pagination'
import { SearchInput } from '../components/ui/SearchInput'
import { Spinner } from '../components/ui/Spinner'
import { useToast } from '../components/ui/Toast'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { formatDateTime } from '../utils/format'
import {
  TRIP_DEPARTURE_MODE_LABELS,
  TRIP_LIFECYCLE_LABELS,
  TRIP_TYPE_LABELS,
  TRIP_VISIBILITY_LABELS,
} from '../utils/trips'

type CostFieldKey = 'costToUs' | 'baseCost' | 'slashedCost' | 'cost'

const COST_FIELDS: Array<{ key: CostFieldKey; label: string }> = [
  { key: 'costToUs', label: 'Cost to us' },
  { key: 'baseCost', label: 'Base cost' },
  { key: 'slashedCost', label: 'Slashed cost' },
  { key: 'cost', label: 'Cost' },
]

const SHARING_OPTIONS: AccommodationSharing[] = ['single', 'double', 'triple', 'other']
const SHARING_LABELS: Record<AccommodationSharing, string> = {
  single: 'Single sharing',
  double: 'Double sharing',
  triple: 'Triple sharing',
  other: 'Other',
}

const LIFECYCLE_TONES: Record<TripLifecycle, 'neutral' | 'warning' | 'success'> = {
  draft: 'neutral',
  in_review: 'warning',
  published: 'success',
}

const LIFECYCLE_OPTIONS: TripLifecycle[] = ['draft', 'in_review', 'published']

const currency = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

function formatMoney(value: number): string {
  return `₹${currency.format(value)}`
}

function formatDate(value: string): string {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function amountsFromLine(line?: TripCostingLine): Record<CostFieldKey, string> {
  return {
    costToUs: line ? String(line.costToUs) : '',
    baseCost: line ? String(line.baseCost) : '',
    slashedCost: line ? String(line.slashedCost) : '',
    cost: line ? String(line.cost) : '',
  }
}

function parseAmounts(draft: Record<CostFieldKey, string>): Record<CostFieldKey, number> | null {
  const parsed = {} as Record<CostFieldKey, number>
  for (const field of COST_FIELDS) {
    const value = Number(draft[field.key])
    if (!draft[field.key].trim() || !Number.isFinite(value) || value < 0) {
      return null
    }
    parsed[field.key] = value
  }
  return parsed
}

export function DeparturesPage() {
  const { can } = useAuth()
  const canManage = can(PERMISSIONS.TRIPS_MANAGE)
  const [search, setSearch] = useState('')
  const [lifecycle, setLifecycle] = useState<TripLifecycle | ''>('')
  const [page, setPage] = useState(1)
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null)
  const [tab, setTab] = useState<'costing' | 'departures'>('costing')
  const debouncedSearch = useDebouncedValue(search, 300)

  const tripsQuery = useQuery({
    queryKey: ['trips', 'departures-options', debouncedSearch, lifecycle, page],
    queryFn: () =>
      listTrips({
        q: debouncedSearch || undefined,
        lifecycle: lifecycle || undefined,
        page,
        limit: 10,
      }),
    placeholderData: keepPreviousData,
  })

  const selectTrip = (trip: Trip) => {
    setSelectedTrip(trip)
    setTab('costing')
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Operations"
        title="Departures & Costing"
        description="Set trip-level costs, create departure batches, and override costing per batch."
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
            aria-label="Search trips for departures and costing"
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
                    const isSelected = selectedTrip?.productId === trip.productId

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
                          <Button
                            size="sm"
                            variant={isSelected ? 'primary' : 'secondary'}
                            onClick={() => selectTrip(trip)}
                          >
                            {isSelected ? 'Selected' : 'Manage'}
                          </Button>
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
            title="No trips found"
            description={
              search || lifecycle
                ? 'No trips match these filters.'
                : 'Create a trip in the Trip Catalogue first.'
            }
          />
        )}
      </section>

      {selectedTrip ? (
        <section className="panel departures-workspace">
          <div className="departures-workspace-head">
            <div>
              <p className="page-eyebrow">Selected trip</p>
              <h2>{selectedTrip.title}</h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={<X size={14} />}
              onClick={() => setSelectedTrip(null)}
            >
              Close
            </Button>
          </div>

          <TripSummary trip={selectedTrip} />

          <div className="departures-tabs" role="tablist" aria-label="Departures and costing">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'costing'}
              className={`departures-tab${tab === 'costing' ? ' is-active' : ''}`}
              onClick={() => setTab('costing')}
            >
              Costing
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'departures'}
              className={`departures-tab${tab === 'departures' ? ' is-active' : ''}`}
              onClick={() => setTab('departures')}
            >
              Departures
            </button>
          </div>

          {tab === 'costing' ? (
            <CostingTab
              key={`costing-${selectedTrip.productId}`}
              trip={selectedTrip}
              canManage={canManage}
            />
          ) : (
            <BatchesTab
              key={`batches-${selectedTrip.productId}`}
              trip={selectedTrip}
              canManage={canManage}
            />
          )}
        </section>
      ) : (
        <section className="panel departures-empty-selection">
          <EmptyState
            icon={<CalendarDays size={22} />}
            title="Select a trip"
            description="Choose a trip from the catalogue above to manage its costing and departure batches."
          />
        </section>
      )}
    </div>
  )
}

function TripSummary({ trip }: { trip: Trip }) {
  return (
    <div className="departures-trip-summary">
      <div>
        <span>Trip code</span>
        <strong>{trip.tripCode ?? 'No code'}</strong>
      </div>
      <div>
        <span>Type</span>
        <strong>{TRIP_TYPE_LABELS[trip.tripType]}</strong>
      </div>
      <div>
        <span>Duration</span>
        <strong>{trip.durationDays} days</strong>
      </div>
      <div>
        <span>Status</span>
        <Badge tone={trip.lifecycle === 'published' ? 'success' : 'neutral'}>
          {TRIP_LIFECYCLE_LABELS[trip.lifecycle]}
        </Badge>
      </div>
      <div className="departures-trip-destinations">
        <span>Destinations</span>
        <strong>
          {trip.destinations.length
            ? trip.destinations.map((destination) => destination.name).join(' · ')
            : 'No destinations'}
        </strong>
      </div>
    </div>
  )
}

function CostingTab({ trip, canManage }: { trip: Trip; canManage: boolean }) {
  const { pushToast } = useToast()
  const queryClient = useQueryClient()
  const costingQuery = useQuery({
    queryKey: ['trip-costing', trip.productId],
    queryFn: () => getTripCosting(trip.productId),
  })
  const [draft, setDraft] = useState<TripCostingLine[] | null>(null)
  const lines = draft ?? costingQuery.data?.lines ?? []

  const saveMutation = useMutation({
    mutationFn: () => updateTripCosting(trip.productId, lines),
    onSuccess: (saved) => {
      setDraft(null)
      queryClient.setQueryData(['trip-costing', trip.productId], saved)
      pushToast('General costing saved.')
    },
    onError: (error) => pushToast(errorMessage(error), 'error'),
  })

  if (costingQuery.isLoading) {
    return (
      <div className="panel-loading">
        <Spinner />
      </div>
    )
  }

  if (costingQuery.isError) {
    return <div className="form-alert">{errorMessage(costingQuery.error)}</div>
  }

  return (
    <div className="departures-tab-panel">
      <div className="departures-tab-head">
        <div>
          <h3>General costing</h3>
          <p>
            Default accommodation and transport lines for this trip. New batches copy these lines
            and can be overridden individually.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={<Save size={14} />}
          loading={saveMutation.isPending}
          disabled={!canManage || draft === null}
          onClick={() => saveMutation.mutate()}
        >
          Save general costing
        </Button>
      </div>

      <CostingLinesEditor lines={lines} onChange={setDraft} canManage={canManage} />
      {!canManage ? (
        <p className="field-hint">You have read-only access to departures and costing.</p>
      ) : null}
    </div>
  )
}

function BatchesTab({ trip, canManage }: { trip: Trip; canManage: boolean }) {
  const { pushToast } = useToast()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [expandedBatchId, setExpandedBatchId] = useState<string | null>(null)

  const batchesQuery = useQuery({
    queryKey: ['trip-batches', trip.productId],
    queryFn: () => listTripBatches(trip.productId),
  })

  const createMutation = useMutation({
    mutationFn: (input: CreateTripBatchInput) => createTripBatch(trip.productId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['trip-batches', trip.productId] })
      setShowForm(false)
      pushToast('Departure batch created.')
    },
    onError: (error) => pushToast(errorMessage(error), 'error'),
  })

  const replicateMutation = useMutation({
    mutationFn: () => replicateTripCosting(trip.productId),
    onSuccess: (batches) => {
      queryClient.setQueryData(['trip-batches', trip.productId], batches)
      pushToast('General costing applied to all batches.')
    },
    onError: (error) => pushToast(errorMessage(error), 'error'),
  })

  const deleteMutation = useMutation({
    mutationFn: (batchId: string) => deleteTripBatch(trip.productId, batchId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['trip-batches', trip.productId] })
      pushToast('Departure batch deleted.')
    },
    onError: (error) => pushToast(errorMessage(error), 'error'),
  })

  const batches = batchesQuery.data ?? []

  return (
    <div className="departures-tab-panel">
      <div className="departures-tab-head">
        <div>
          <h3>Departure batches</h3>
          <p>Create date ranges for this trip, then replicate or customise costing per batch.</p>
        </div>
        {canManage ? (
          <div className="departures-tab-actions">
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus size={14} />}
              onClick={() => setShowForm((open) => !open)}
            >
              New batch
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<Save size={14} />}
              loading={replicateMutation.isPending}
              disabled={!batches.length}
              onClick={() => replicateMutation.mutate()}
            >
              Apply general costing to all
            </Button>
          </div>
        ) : null}
      </div>

      {showForm ? (
        <BatchForm
          loading={createMutation.isPending}
          onCancel={() => setShowForm(false)}
          onCreate={(input) => createMutation.mutate(input)}
        />
      ) : null}

      {batchesQuery.isError ? (
        <div className="form-alert">{errorMessage(batchesQuery.error)}</div>
      ) : null}

      {batchesQuery.isLoading ? (
        <div className="panel-loading">
          <Spinner />
        </div>
      ) : batches.length === 0 ? (
        <EmptyState
          icon={<CalendarDays size={22} />}
          title="No departure batches yet"
          description={
            canManage
              ? 'Create a batch with a start and end date to begin.'
              : 'No batches have been created for this trip.'
          }
        />
      ) : (
        <div className="departures-batch-list">
          {batches.map((batch) => (
            <article className="departures-batch-card" key={batch.id}>
              <div className="departures-batch-head">
                <div className="departures-batch-dates">
                  <CalendarDays size={16} />
                  <div>
                    <strong>
                      {formatDate(batch.startDate)} → {formatDate(batch.endDate)}
                    </strong>
                    <span>
                      {batch.lines.length} costing {batch.lines.length === 1 ? 'line' : 'lines'} ·
                      updated {formatDateTime(batch.updatedAt)}
                    </span>
                  </div>
                </div>
                {canManage ? (
                  <div className="departures-batch-actions">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<Pencil size={13} />}
                      onClick={() =>
                        setExpandedBatchId(expandedBatchId === batch.id ? null : batch.id)
                      }
                    >
                      {expandedBatchId === batch.id ? 'Close costing' : 'Edit costing'}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      icon={<Trash2 size={13} />}
                      loading={deleteMutation.isPending}
                      onClick={() => deleteMutation.mutate(batch.id)}
                    >
                      Delete
                    </Button>
                  </div>
                ) : null}
              </div>

              <BatchCostingSummary lines={batch.lines} />

              {expandedBatchId === batch.id ? (
                <BatchCostingPanel
                  trip={trip}
                  batch={batch}
                  onSaved={() => setExpandedBatchId(null)}
                />
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

function BatchCostingPanel({
  trip,
  batch,
  onSaved,
}: {
  trip: Trip
  batch: TripBatch
  onSaved: () => void
}) {
  const { pushToast } = useToast()
  const queryClient = useQueryClient()
  const [lines, setLines] = useState<TripCostingLine[]>(batch.lines)

  const saveMutation = useMutation({
    mutationFn: () => updateTripBatch(trip.productId, batch.id, { lines }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['trip-batches', trip.productId] })
      pushToast('Batch costing saved.')
      onSaved()
    },
    onError: (error) => pushToast(errorMessage(error), 'error'),
  })

  return (
    <div className="departures-batch-costing">
      <div className="departures-tab-head">
        <div>
          <h4>Dynamic batch costing</h4>
          <p>These lines apply only to this batch.</p>
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={<Save size={14} />}
          loading={saveMutation.isPending}
          disabled={saveMutation.isPending}
          onClick={() => saveMutation.mutate()}
        >
          Save batch costing
        </Button>
      </div>
      <CostingLinesEditor lines={lines} onChange={setLines} canManage />
    </div>
  )
}

function BatchForm({
  loading,
  onCreate,
  onCancel,
}: {
  loading: boolean
  onCreate: (input: CreateTripBatchInput) => void
  onCancel: () => void
}) {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [error, setError] = useState('')

  const submit = () => {
    if (!startDate || !endDate) {
      setError('Choose both the start and end date.')
      return
    }
    if (endDate < startDate) {
      setError('End date must be on or after the start date.')
      return
    }
    setError('')
    onCreate({ startDate, endDate })
  }

  return (
    <div className="trip-component-form departures-batch-form">
      <div className="form-grid two-columns">
        <Field label="Start date" htmlFor="departures-batch-start">
          <input
            id="departures-batch-start"
            className="input"
            type="date"
            value={startDate}
            onChange={(event) => {
              setStartDate(event.target.value)
              setError('')
            }}
          />
        </Field>
        <Field label="End date" htmlFor="departures-batch-end">
          <input
            id="departures-batch-end"
            className="input"
            type="date"
            value={endDate}
            onChange={(event) => {
              setEndDate(event.target.value)
              setError('')
            }}
          />
        </Field>
      </div>
      {error ? <p className="field-error">{error}</p> : null}
      <div className="trip-component-form-footer">
        <Button
          variant="primary"
          size="sm"
          icon={<Plus size={13} />}
          loading={loading}
          onClick={submit}
        >
          Create batch
        </Button>
        <Button variant="ghost" size="sm" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <span className="field-hint">New batches copy the general costing lines.</span>
      </div>
    </div>
  )
}

function BatchCostingSummary({ lines }: { lines: TripCostingLine[] }) {
  if (!lines.length) {
    return <span className="service-empty-note">No costing lines on this batch.</span>
  }

  return (
    <div className="costing-line-list departures-batch-costing-summary">
      {lines.map((line) => (
        <CostingLineCard line={line} key={line.id} canManage={false} />
      ))}
    </div>
  )
}

function CostingLinesEditor({
  lines,
  onChange,
  canManage,
}: {
  lines: TripCostingLine[]
  onChange: (lines: TripCostingLine[]) => void
  canManage: boolean
}) {
  const [editing, setEditing] = useState<
    TripCostingLine | 'new-accommodation' | 'new-transport' | null
  >(null)
  const editingLine = typeof editing === 'object' && editing !== null ? editing : undefined
  const editingCategory =
    editing === 'new-accommodation' || editingLine?.category === 'accommodation'
      ? 'accommodation'
      : editing === 'new-transport' || editingLine?.category === 'transport'
        ? 'transport'
        : null
  const activeCategory = lines[0]?.category ?? null

  const saveLine = (line: TripCostingLine) => {
    onChange(
      lines.some((item) => item.id === line.id)
        ? lines.map((item) => (item.id === line.id ? line : item))
        : [...lines, line],
    )
    setEditing(null)
  }

  return (
    <div className="costing-lines-editor">
      {canManage ? (
        <div className="trip-component-add-row">
          {activeCategory !== 'transport' ? (
            <Button
              variant="secondary"
              size="sm"
              icon={<BedDouble size={13} />}
              onClick={() => setEditing('new-accommodation')}
            >
              Add accommodation
            </Button>
          ) : null}
          {activeCategory !== 'accommodation' ? (
            <Button
              variant="secondary"
              size="sm"
              icon={<Bus size={13} />}
              onClick={() => setEditing('new-transport')}
            >
              Add transport
            </Button>
          ) : null}
        </div>
      ) : null}

      {canManage && activeCategory ? (
        <p className="field-hint">
          This costing uses {activeCategory === 'accommodation' ? 'accommodation' : 'transport'}{' '}
          only. Remove all lines to switch to the other basis.
        </p>
      ) : null}

      {editingCategory ? (
        <CostingLineForm
          key={editingLine?.id ?? editingCategory}
          category={editingCategory}
          line={editingLine}
          onSave={saveLine}
          onCancel={() => setEditing(null)}
        />
      ) : null}

      {lines.length === 0 ? (
        <span className="service-empty-note">
          No costing lines yet. Add an accommodation or transport option.
        </span>
      ) : (
        <div className="costing-line-list">
          {lines.map((line) => (
            <CostingLineCard
              line={line}
              canManage={canManage}
              key={line.id}
              onEdit={() => setEditing(line)}
              onRemove={() => onChange(lines.filter((item) => item.id !== line.id))}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function CostingLineCard({
  line,
  canManage,
  onEdit,
  onRemove,
}: {
  line: TripCostingLine
  canManage: boolean
  onEdit?: () => void
  onRemove?: () => void
}) {
  return (
    <article className="costing-line-card">
      <div className="costing-line-head">
        <Badge tone={line.category === 'accommodation' ? 'info' : 'accent'}>
          {line.category === 'accommodation' ? 'Accommodation' : 'Transport'}
        </Badge>
        <div className="costing-line-title">
          <strong>{line.label}</strong>
          <span>
            {line.category === 'accommodation'
              ? SHARING_LABELS[line.sharing]
              : line.vehicleName}
          </span>
        </div>
        {canManage && onEdit && onRemove ? (
          <div className="costing-line-actions">
            <button type="button" className="icon-button" aria-label="Edit line" onClick={onEdit}>
              <Pencil size={13} />
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label="Remove line"
              onClick={onRemove}
            >
              <Trash2 size={13} />
            </button>
          </div>
        ) : null}
      </div>
      <div className="costing-line-amounts">
        {COST_FIELDS.map((field) => (
          <div key={field.key}>
            <span>{field.label}</span>
            <strong>{formatMoney(line[field.key])}</strong>
          </div>
        ))}
      </div>
    </article>
  )
}

function CostingLineForm({
  category,
  line,
  onSave,
  onCancel,
}: {
  category: 'accommodation' | 'transport'
  line?: TripCostingLine
  onSave: (line: TripCostingLine) => void
  onCancel: () => void
}) {
  const isAccommodation = category === 'accommodation'
  const [sharing, setSharing] = useState<AccommodationSharing>(
    line?.category === 'accommodation' ? line.sharing : 'double',
  )
  const [label, setLabel] = useState(line?.label ?? '')
  const [vehicleId, setVehicleId] = useState(
    line?.category === 'transport' ? line.vehicleId : '',
  )
  const [amounts, setAmounts] = useState<Record<CostFieldKey, string>>(() =>
    amountsFromLine(line),
  )
  const [error, setError] = useState('')

  const vehiclesQuery = useQuery({
    queryKey: ['service-inventory', 'departures-vehicle-options'],
    queryFn: () => listServiceInventory({ type: 'vehicle', limit: 100 }),
    enabled: !isAccommodation,
  })
  const vehicles: ServiceInventory[] = vehiclesQuery.data?.data ?? []
  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === vehicleId)

  const save = () => {
    const parsed = parseAmounts(amounts)
    if (!parsed) {
      setError('Enter valid non-negative amounts for every cost field.')
      return
    }

    if (isAccommodation) {
      if (sharing === 'other' && !label.trim()) {
        setError('Add a label for the other accommodation option.')
        return
      }
      onSave({
        id: line?.id ?? crypto.randomUUID(),
        category: 'accommodation',
        sharing,
        label: label.trim(),
        ...parsed,
      })
      return
    }

    if (!selectedVehicle) {
      setError('Choose a vehicle from service inventory.')
      return
    }
    onSave({
      id: line?.id ?? crypto.randomUUID(),
      category: 'transport',
      vehicleId: selectedVehicle.id,
      vehicleName: selectedVehicle.name,
      label: label.trim() || selectedVehicle.name,
      ...parsed,
    })
  }

  return (
    <div className="trip-component-form">
      <div className="form-grid two-columns">
        {isAccommodation ? (
          <Field label="Sharing option" htmlFor="costing-line-sharing">
            <select
              id="costing-line-sharing"
              className="select"
              value={sharing}
              onChange={(event) => {
                setSharing(event.target.value as AccommodationSharing)
                setError('')
              }}
            >
              {SHARING_OPTIONS.map((value) => (
                <option value={value} key={value}>
                  {SHARING_LABELS[value]}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <Field label="Vehicle" htmlFor="costing-line-vehicle">
            <select
              id="costing-line-vehicle"
              className="select"
              value={vehicleId}
              onChange={(event) => {
                setVehicleId(event.target.value)
                setError('')
              }}
            >
              <option value="">
                {vehiclesQuery.isLoading
                  ? 'Loading vehicles…'
                  : vehicles.length
                    ? 'Select a vehicle'
                    : 'No vehicles in service inventory'}
              </option>
              {vehicles.map((vehicle) => (
                <option value={vehicle.id} key={vehicle.id}>
                  {vehicle.name} · {vehicle.supplierName}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field
          label={isAccommodation ? 'Option label' : 'Transport label'}
          htmlFor="costing-line-label"
          hint={isAccommodation ? 'Required for the “Other” sharing option.' : 'Defaults to the vehicle name.'}
        >
          <input
            id="costing-line-label"
            className="input"
            value={label}
            onChange={(event) => {
              setLabel(event.target.value)
              setError('')
            }}
            placeholder={isAccommodation ? 'e.g. Family room' : 'e.g. Airport transfer'}
          />
        </Field>
      </div>

      <div className="form-grid four-columns">
        {COST_FIELDS.map((field) => (
          <Field label={field.label} htmlFor={`costing-line-${field.key}`} key={field.key}>
            <input
              id={`costing-line-${field.key}`}
              className="input"
              type="number"
              min={0}
              step="0.01"
              value={amounts[field.key]}
              onChange={(event) => {
                setAmounts((current) => ({ ...current, [field.key]: event.target.value }))
                setError('')
              }}
              placeholder="0"
            />
          </Field>
        ))}
      </div>

      {error ? <p className="field-error">{error}</p> : null}

      <div className="trip-component-form-footer">
        <Button variant="primary" size="sm" icon={<Save size={13} />} onClick={save}>
          {line ? 'Update line' : 'Add line'}
        </Button>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  )
}
