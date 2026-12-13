import { zodResolver } from '@hookform/resolvers/zod'
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  ArrowUpRight,
  BarChart3,
  CalendarCheck,
  CalendarDays,
  Flame,
  MapPin,
  Plane,
  Plus,
  Target,
  TrendingUp,
  UsersRound,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'

import { errorMessage } from '../api/client'
import {
  addLeadBooking,
  getSalesPerformance,
  listFreshLeads,
  listTripBatches,
  updateFreshLead,
} from '../api/endpoints'
import type {
  AddLeadBookingInput,
  FreshLead,
  LeadBookingKind,
  LeadStatus,
  Trip,
  TripBatch,
  UpdateFreshLeadInput,
} from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { PERMISSIONS } from '../auth/permissions'
import { TripPicker } from '../components/trips/TripPicker'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Field } from '../components/ui/Field'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { Pagination } from '../components/ui/Pagination'
import { SearchInput } from '../components/ui/SearchInput'
import { Spinner } from '../components/ui/Spinner'
import { useToast } from '../components/ui/Toast'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import {
  AGE_TONES,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_TONES,
  formatValue,
} from '../utils/crm'
import { formatTripBatchRange } from '../utils/trips'

type LeadScope = 'mine' | 'all'

const LEAD_STATUSES: LeadStatus[] = ['fresh', 'follow_up', 'won', 'lost', 'unassigned']

const bookingSchema = z.object({
  title: z.string().trim().min(2, 'Give the booking a name.').max(150),
  destination: z.string().trim().max(200).optional(),
  travellers: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || (Number.isInteger(Number(value)) && Number(value) >= 1),
      'Enter a valid number of travellers.',
    )
    .optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  serviceType: z.string().trim().optional(),
  serviceDate: z.string().trim().optional(),
  amount: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || (Number.isFinite(Number(value)) && Number(value) >= 0),
      'Enter a valid amount.',
    )
    .optional(),
  notes: z.string().trim().max(5_000).optional(),
})
type BookingFormValues = z.infer<typeof bookingSchema>

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function percentage(value: number, max: number): number {
  if (value <= 0 || max <= 0) {
    return 0
  }
  return Math.max(3, Math.round((value / max) * 100))
}

export function SalesPerformancePage() {
  const { user, can } = useAuth()
  const { pushToast } = useToast()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const canManage = can(PERMISSIONS.CRM_MANAGE)
  const [scope, setScope] = useState<LeadScope>('mine')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<LeadStatus | ''>('')
  const [bookingLead, setBookingLead] = useState<FreshLead | null>(null)
  const debouncedSearch = useDebouncedValue(search, 300)

  const performanceQuery = useQuery({
    queryKey: ['spd', 'performance'],
    queryFn: getSalesPerformance,
  })

  const leadsQuery = useQuery({
    queryKey: [
      'spd',
      'leads',
      scope,
      user?.id,
      page,
      debouncedSearch,
      status,
    ],
    queryFn: () =>
      listFreshLeads({
        assignedTo: scope === 'mine' ? user?.id : undefined,
        q: debouncedSearch || undefined,
        status: status || undefined,
        page,
        limit: 20,
      }),
    enabled: Boolean(user),
    placeholderData: keepPreviousData,
  })

  const updateLeadMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateFreshLeadInput }) =>
      updateFreshLead(id, input),
    onSuccess: () => {
      pushToast('Lead updated.')
      void queryClient.invalidateQueries({ queryKey: ['spd'] })
      void queryClient.invalidateQueries({ queryKey: ['crm', 'leads'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (error) => pushToast(errorMessage(error), 'error'),
  })

  const performance = performanceQuery.data
  const totals = performance?.totals
  const maxSalespersonRevenue = Math.max(
    1,
    ...(performance?.salespeople.map((person) => person.revenue) ?? []),
  )
  const maxDestinationRevenue = Math.max(
    1,
    ...(performance?.destinations.map((destination) => destination.revenue) ?? []),
  )

  const changeScope = (nextScope: LeadScope) => {
    setScope(nextScope)
    setPage(1)
  }

  const updateLeadStatus = (lead: FreshLead, nextStatus: LeadStatus) => {
    if (nextStatus === lead.status) {
      return
    }
    updateLeadMutation.mutate({ id: lead.id, input: { status: nextStatus } })
  }

  const toggleHot = (lead: FreshLead) => {
    updateLeadMutation.mutate({ id: lead.id, input: { isHot: !lead.isHot } })
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Sales"
        title="Sales Performance Dashboard"
        description="Track conversion, booking revenue, destination contribution, and the leads you are working right now."
      />

      {performanceQuery.isError ? (
        <div className="form-alert">{errorMessage(performanceQuery.error)}</div>
      ) : null}

      <section className="stat-grid spd-kpi-grid">
        <article className="stat-card tone-coral">
          <div className="stat-card-top">
            <span className="stat-icon">
              <UsersRound size={19} />
            </span>
            <TrendingUp size={16} className="stat-arrow" />
          </div>
          <p>Total leads</p>
          <strong>
            {totals ? totals.totalLeads.toLocaleString() : <Spinner size="sm" />}
          </strong>
          <small className="spd-stat-note">
            {totals ? `${totals.assignedLeads} assigned to sales` : 'Loading lead data'}
          </small>
        </article>

        <article className="stat-card tone-gold">
          <div className="stat-card-top">
            <span className="stat-icon">
              <Target size={19} />
            </span>
            <TrendingUp size={16} className="stat-arrow" />
          </div>
          <p>Won conversion</p>
          <strong>{totals ? `${totals.conversionRate}%` : <Spinner size="sm" />}</strong>
          <small className="spd-stat-note">
            {totals ? `${totals.wonLeads} leads marked won` : 'Loading conversion'}
          </small>
        </article>

        <article className="stat-card tone-teal">
          <div className="stat-card-top">
            <span className="stat-icon">
              <CalendarCheck size={19} />
            </span>
            <TrendingUp size={16} className="stat-arrow" />
          </div>
          <p>Total bookings</p>
          <strong>
            {totals ? totals.totalBookings.toLocaleString() : <Spinner size="sm" />}
          </strong>
          <small className="spd-stat-note">Trip and service bookings</small>
        </article>

        <article className="stat-card tone-violet">
          <div className="stat-card-top">
            <span className="stat-icon">
              <Wallet size={19} />
            </span>
            <TrendingUp size={16} className="stat-arrow" />
          </div>
          <p>Booking revenue</p>
          <strong>{totals ? formatValue(totals.totalRevenue) : <Spinner size="sm" />}</strong>
          <small className="spd-stat-note">Total value across all bookings</small>
        </article>
      </section>

      <div className="spd-insight-grid">
        <section className="panel">
          <div className="crm-section-header">
            <div>
              <h2>Performance of Sales</h2>
              <p>Bookings, revenue, assigned leads, and win rate by salesperson.</p>
            </div>
            <span className="panel-icon">
              <BarChart3 size={18} />
            </span>
          </div>

          {performanceQuery.isLoading ? (
            <div className="panel-loading">
              <Spinner />
            </div>
          ) : performance?.salespeople.length ? (
            <div className="spd-rank-list">
              {performance.salespeople.map((salesperson, index) => {
                const isCurrentUser = salesperson.userId === user?.id
                return (
                  <article
                    className={`spd-rank-row${isCurrentUser ? ' is-current' : ''}`}
                    key={salesperson.userId}
                  >
                    <span className="spd-rank-index">{index + 1}</span>
                    <div className="spd-rank-main">
                      <div className="spd-rank-head">
                        <span className="spd-rank-name">
                          {salesperson.name || 'Unknown salesperson'}
                          {isCurrentUser ? <Badge tone="accent">You</Badge> : null}
                        </span>
                        <strong>{formatValue(salesperson.revenue)}</strong>
                      </div>
                      <div className="spd-rank-sub">
                        <span>
                          {salesperson.bookings}{' '}
                          {salesperson.bookings === 1 ? 'booking' : 'bookings'}
                        </span>
                        <span>
                          {salesperson.assignedLeads} leads ·{' '}
                          {salesperson.conversionRate}% won
                        </span>
                      </div>
                      <div className="spd-bar-track">
                        <span
                          style={{
                            width: `${percentage(
                              salesperson.revenue,
                              maxSalespersonRevenue,
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <EmptyState
              icon={<TrendingUp size={22} />}
              title="No sales performance yet"
              description="Assign leads and create bookings to populate this leaderboard."
            />
          )}
        </section>

        <section className="panel">
          <div className="crm-section-header">
            <div>
              <h2>Destination contribution</h2>
              <p>Where booking revenue and volume are coming from.</p>
            </div>
            <span className="panel-icon">
              <MapPin size={18} />
            </span>
          </div>

          {performanceQuery.isLoading ? (
            <div className="panel-loading">
              <Spinner />
            </div>
          ) : performance?.destinations.length ? (
            <div className="spd-rank-list">
              {performance.destinations.map((destination) => (
                <article className="spd-destination-row" key={destination.destination}>
                  <span className="spd-destination-pin">
                    <MapPin size={14} />
                  </span>
                  <div className="spd-rank-main">
                    <div className="spd-rank-head">
                      <span className="spd-rank-name">{destination.destination}</span>
                      <strong>{formatValue(destination.revenue)}</strong>
                    </div>
                    <div className="spd-rank-sub">
                      <span>
                        {destination.bookings}{' '}
                        {destination.bookings === 1 ? 'booking' : 'bookings'}
                      </span>
                    </div>
                    <div className="spd-bar-track">
                      <span
                        style={{
                          width: `${percentage(
                            destination.revenue,
                            maxDestinationRevenue,
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<MapPin size={22} />}
              title="No destination revenue yet"
              description="Destination contribution appears when bookings are created."
            />
          )}
        </section>
      </div>

      <section className="panel crm-panel">
        <div className="crm-section-header spd-leads-header">
          <div>
            <h2>Lead management</h2>
            <p>
              Work your assigned bucket or switch to every lead, then move status,
              flag hot leads, and record bookings without leaving the dashboard.
            </p>
          </div>
          <div className="view-switch" aria-label="Lead scope">
            <button
              type="button"
              className={`view-switch-btn${scope === 'mine' ? ' is-active' : ''}`}
              aria-pressed={scope === 'mine'}
              onClick={() => changeScope('mine')}
            >
              My Leads
            </button>
            <button
              type="button"
              className={`view-switch-btn${scope === 'all' ? ' is-active' : ''}`}
              aria-pressed={scope === 'all'}
              onClick={() => changeScope('all')}
            >
              All Leads
            </button>
          </div>
        </div>

        <div className="table-toolbar">
          <SearchInput
            placeholder="Search these leads by name, phone, destination, or UTM…"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            aria-label="Search SPD leads"
          />
          <div className="toolbar-filters">
            <select
              className="select toolbar-select"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as LeadStatus | '')
                setPage(1)
              }}
              aria-label="Filter SPD leads by status"
            >
              <option value="">All statuses</option>
              {LEAD_STATUSES.map((value) => (
                <option value={value} key={value}>
                  {LEAD_STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {leadsQuery.isError ? (
          <div className="form-alert">{errorMessage(leadsQuery.error)}</div>
        ) : null}

        {leadsQuery.isLoading ? (
          <div className="panel-loading">
            <Spinner />
          </div>
        ) : leadsQuery.data?.data.length ? (
          <>
            <div className="crm-lead-grid">
              {leadsQuery.data.data.map((lead) => {
                const bookingRevenue = lead.bookings.reduce(
                  (total, booking) => total + (booking.amount ?? 0),
                  0,
                )
                const isUpdating =
                  updateLeadMutation.isPending &&
                  updateLeadMutation.variables?.id === lead.id

                return (
                  <article className="crm-lead-card spd-lead-card" key={lead.id}>
                    <div className="crm-lead-head">
                      <span className="crm-lead-avatar">
                        {initials(lead.leadInfo.name) || 'L'}
                      </span>
                      <div className="crm-lead-title">
                        <strong>{lead.leadInfo.name}</strong>
                        <span>
                          {lead.leadInfo.destination || 'Destination not provided'}
                        </span>
                      </div>
                      <div className="crm-lead-badges">
                        {lead.isHot ? (
                          <Badge tone="danger">
                            <Flame size={10} /> Hot
                          </Badge>
                        ) : null}
                        <Badge tone={LEAD_STATUS_TONES[lead.status]}>
                          {LEAD_STATUS_LABELS[lead.status]}
                        </Badge>
                        <Badge tone={AGE_TONES[lead.age.stage]}>{lead.age.label}</Badge>
                      </div>
                    </div>

                    <div className="crm-lead-contact">
                      <span>{lead.leadInfo.phoneNumber || 'No phone'}</span>
                      <span>{lead.leadInfo.email || 'No email'}</span>
                    </div>

                    <div className="spd-lead-summary">
                      <div>
                        <span>Assigned to</span>
                        <strong>{lead.assignedTo?.name ?? 'Unassigned'}</strong>
                      </div>
                      <div>
                        <span>Bookings</span>
                        <strong>{lead.bookings.length}</strong>
                      </div>
                      <div>
                        <span>Booked value</span>
                        <strong>{formatValue(bookingRevenue)}</strong>
                      </div>
                    </div>

                    {canManage ? (
                      <div className="spd-lead-controls">
                        <label className="spd-inline-control">
                          <span>Status</span>
                          <select
                            className="select"
                            value={lead.status}
                            onChange={(event) =>
                              updateLeadStatus(
                                lead,
                                event.target.value as LeadStatus,
                              )
                            }
                            disabled={isUpdating}
                            aria-label={`Change status for ${lead.leadInfo.name}`}
                          >
                            {LEAD_STATUSES.map((value) => (
                              <option value={value} key={value}>
                                {LEAD_STATUS_LABELS[value]}
                              </option>
                            ))}
                          </select>
                        </label>
                        <Button
                          variant={lead.isHot ? 'danger' : 'ghost'}
                          size="sm"
                          icon={<Flame size={13} />}
                          onClick={() => toggleHot(lead)}
                          disabled={isUpdating}
                        >
                          {lead.isHot ? 'Hot lead' : 'Mark hot'}
                        </Button>
                      </div>
                    ) : null}

                    <div className="crm-lead-actions">
                      {canManage ? (
                        <>
                          <Button
                            variant="secondary"
                            size="sm"
                            icon={<Plus size={13} />}
                            onClick={() => setBookingLead(lead)}
                          >
                            Add booking
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            icon={<ArrowUpRight size={13} />}
                            onClick={() =>
                              navigate(`/crm/leads/${lead.id}?action=opportunity`)
                            }
                            disabled={!lead.assignedTo}
                            title={
                              lead.assignedTo
                                ? 'Create an opportunity against this lead'
                                : 'Assign a salesperson first'
                            }
                          >
                            Create Opportunity
                          </Button>
                        </>
                      ) : null}
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => navigate(`/crm/leads/${lead.id}`)}
                      >
                        Open lead
                      </Button>
                    </div>
                  </article>
                )
              })}
            </div>
            <Pagination
              meta={{ ...leadsQuery.data.meta, page }}
              onPageChange={setPage}
            />
          </>
        ) : (
          <EmptyState
            icon={<UsersRound size={22} />}
            title={
              scope === 'mine'
                ? 'No leads assigned to you yet'
                : 'No leads match these filters'
            }
            description={
              scope === 'mine'
                ? 'When a lead is assigned to you it will appear in this working bucket.'
                : 'Try a broader search term or clear the status filter.'
            }
          />
        )}
      </section>

      {bookingLead ? (
        <BookingModal lead={bookingLead} onClose={() => setBookingLead(null)} />
      ) : null}
    </div>
  )
}

function BookingModal({ lead, onClose }: { lead: FreshLead; onClose: () => void }) {
  const { pushToast } = useToast()
  const queryClient = useQueryClient()
  const [kind, setKind] = useState<LeadBookingKind>('trip')
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null)
  const [selectedBatchId, setSelectedBatchId] = useState('')
  const batchesQuery = useQuery({
    queryKey: ['trip-batches', selectedTrip?.productId, 'booking'],
    queryFn: () => listTripBatches(selectedTrip?.productId ?? ''),
    enabled: Boolean(selectedTrip),
  })
  const batches: TripBatch[] = batchesQuery.data ?? []
  const selectedBatch =
    batches.find((batch) => batch.id === selectedBatchId) ?? batches[0] ?? null
  const hasBatches = batches.length > 0
  const batchDatesPending = Boolean(selectedTrip) && batchesQuery.isLoading
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      title: '',
      destination: lead.leadInfo.destination,
      travellers: '',
      startDate: '',
      endDate: '',
      serviceType: '',
      serviceDate: '',
      amount: '',
      notes: '',
    },
  })

  const mutation = useMutation({
    mutationFn: (input: AddLeadBookingInput) => addLeadBooking(lead.id, input),
    onSuccess: () => {
      pushToast('Booking created against this lead.')
      void queryClient.invalidateQueries({ queryKey: ['spd'] })
      void queryClient.invalidateQueries({ queryKey: ['crm'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      onClose()
    },
    onError: (error) => pushToast(errorMessage(error), 'error'),
  })

  const submit = (values: BookingFormValues) => {
    mutation.mutate({
      kind,
      tripId: kind === 'trip' ? selectedTrip?.productId ?? null : null,
      title: values.title,
      destination: values.destination,
      travellers:
        kind === 'trip' && values.travellers ? Number(values.travellers) : null,
      startDate:
        kind === 'trip'
          ? hasBatches
            ? selectedBatch?.startDate ?? null
            : values.startDate || null
          : null,
      endDate:
        kind === 'trip'
          ? hasBatches
            ? selectedBatch?.endDate ?? null
            : values.endDate || null
          : null,
      serviceType: kind === 'service' ? values.serviceType || null : null,
      serviceDate: kind === 'service' ? values.serviceDate || null : null,
      amount: values.amount ? Number(values.amount) : null,
      notes: values.notes,
    })
  }

  const selectTrip = (trip: Trip | null) => {
    setSelectedTrip(trip)
    setSelectedBatchId('')
    if (trip) {
      setValue('title', trip.title, { shouldValidate: true, shouldDirty: true })
      const primaryDestination = trip.destinations.find((destination) => destination.isPrimary)
      if (primaryDestination) {
        setValue('destination', primaryDestination.name, {
          shouldValidate: true,
          shouldDirty: true,
        })
      }
    }
  }

  return (
    <Modal
      open
      size="lg"
      title={`Add booking for ${lead.leadInfo.name}`}
      description="Record a trip or service booking against this lead."
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="spd-booking-form"
            variant="primary"
            icon={<Plus size={14} />}
            loading={mutation.isPending}
            disabled={batchDatesPending}
          >
            Create booking
          </Button>
        </>
      }
    >
      <div className="view-switch booking-kind-switch" aria-label="Booking type">
        <button
          type="button"
          className={`view-switch-btn${kind === 'trip' ? ' is-active' : ''}`}
          aria-pressed={kind === 'trip'}
          onClick={() => setKind('trip')}
        >
          <Plane size={14} />
          Book a Trip
        </button>
        <button
          type="button"
          className={`view-switch-btn${kind === 'service' ? ' is-active' : ''}`}
          aria-pressed={kind === 'service'}
          onClick={() => setKind('service')}
        >
          <CalendarDays size={14} />
          Book Services
        </button>
      </div>

      <form
        id="spd-booking-form"
        className="form-stack"
        onSubmit={handleSubmit(submit)}
      >
        {mutation.isError ? (
          <div className="form-alert">{errorMessage(mutation.error)}</div>
        ) : null}

        {kind === 'trip' ? (
          <TripPicker
            selected={selectedTrip}
            onSelect={selectTrip}
            label="Map to trip (optional)"
          />
        ) : null}

        <div className="form-grid two-columns">
          <Field
            label={kind === 'trip' ? 'Trip name' : 'Service booking name'}
            htmlFor="spd-booking-title"
            error={errors.title?.message}
            required
          >
            <input
              id="spd-booking-title"
              className="input"
              {...register('title')}
            />
          </Field>
          <Field label="Destination" htmlFor="spd-booking-destination">
            <input
              id="spd-booking-destination"
              className="input"
              {...register('destination')}
            />
          </Field>
        </div>

        {kind === 'trip' ? (
          <div className={`form-grid ${hasBatches ? 'two-columns' : 'three-columns'}`}>
            <Field label="Travellers" htmlFor="spd-booking-travellers">
              <input
                id="spd-booking-travellers"
                className="input"
                inputMode="numeric"
                {...register('travellers')}
              />
            </Field>
            {hasBatches ? (
              <Field label="Departure batch" htmlFor="spd-booking-batch">
                <select
                  id="spd-booking-batch"
                  className="select"
                  value={selectedBatch?.id ?? ''}
                  onChange={(event) => setSelectedBatchId(event.target.value)}
                >
                  {batches.map((batch) => (
                    <option value={batch.id} key={batch.id}>
                      {formatTripBatchRange(batch)}
                    </option>
                  ))}
                </select>
              </Field>
            ) : (
              <>
                <Field label="Start date" htmlFor="spd-booking-start">
                  <input
                    id="spd-booking-start"
                    className="input"
                    type="date"
                    {...register('startDate')}
                  />
                </Field>
                <Field label="End date" htmlFor="spd-booking-end">
                  <input
                    id="spd-booking-end"
                    className="input"
                    type="date"
                    {...register('endDate')}
                  />
                </Field>
              </>
            )}
          </div>
        ) : (
          <div className="form-grid two-columns">
            <Field label="Service type" htmlFor="spd-booking-service-type">
              <select
                id="spd-booking-service-type"
                className="select"
                {...register('serviceType')}
              >
                <option value="">Choose a service</option>
                <option value="hotel">Hotel</option>
                <option value="visa">Visa</option>
                <option value="transfer">Transfer</option>
                <option value="activity">Activity</option>
                <option value="insurance">Insurance</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Field label="Service date" htmlFor="spd-booking-service-date">
              <input
                id="spd-booking-service-date"
                className="input"
                type="date"
                {...register('serviceDate')}
              />
            </Field>
          </div>
        )}

        {kind === 'trip' && selectedTrip ? (
          <p className="field-hint">
            {batchDatesPending
              ? 'Loading departure batches…'
              : hasBatches
                ? 'Booking dates come from the selected departure batch.'
                : 'This trip has no departure batches yet; enter the start and end dates manually.'}
          </p>
        ) : null}

        <div className="form-grid two-columns">
          <Field label="Amount" htmlFor="spd-booking-amount">
            <input
              id="spd-booking-amount"
              className="input"
              inputMode="decimal"
              {...register('amount')}
            />
          </Field>
          <Field label="Notes" htmlFor="spd-booking-notes">
            <textarea
              id="spd-booking-notes"
              className="textarea"
              rows={2}
              {...register('notes')}
            />
          </Field>
        </div>
      </form>
    </Modal>
  )
}
