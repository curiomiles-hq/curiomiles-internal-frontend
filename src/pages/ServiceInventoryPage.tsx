import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  BedDouble,
  Car,
  ImagePlus,
  MapPin,
  Pencil,
  Plus,
  Ticket,
  X,
} from 'lucide-react'
import { useState } from 'react'

import { errorMessage } from '../api/client'
import {
  createServiceInventoryItem,
  listCities,
  listServiceInventory,
  listServiceInventoryDestinations,
  updateServiceInventoryItem,
} from '../api/endpoints'
import type {
  ActivityCategory,
  ActivityDifficulty,
  CreateServiceInventoryInput,
  ServiceDestination,
  ServiceInventory,
  ServiceInventoryMediaFilter,
  ServiceInventoryStatus,
  ServiceInventoryType,
  StayMeal,
  StayPropertyType,
  VehicleType,
} from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { PERMISSIONS } from '../auth/permissions'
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
import { formatDateTime } from '../utils/format'
import {
  ACTIVITY_CATEGORY_LABELS,
  ACTIVITY_DIFFICULTY_LABELS,
  SERVICE_INVENTORY_TYPES,
  SERVICE_STATUS_LABELS,
  SERVICE_TYPE_DESCRIPTIONS,
  SERVICE_TYPE_LABELS,
  SERVICE_TYPE_PLURALS,
  STAY_MEAL_LABELS,
  STAY_PROPERTY_TYPE_LABELS,
  VEHICLE_TYPE_LABELS,
  serviceCoverImage,
  serviceDetailsSummary,
} from '../utils/services'

const TYPE_ICONS: Record<ServiceInventoryType, typeof BedDouble> = {
  stay: BedDouble,
  vehicle: Car,
  activity: Ticket,
}

const STATUS_OPTIONS: ServiceInventoryStatus[] = ['active', 'inactive']
const STAY_TYPES: StayPropertyType[] = [
  'hotel',
  'resort',
  'villa',
  'homestay',
  'apartment',
  'guesthouse',
  'other',
]
const VEHICLE_TYPES: VehicleType[] = ['car', 'suv', 'van', 'coach', 'bus', 'bike', 'other']
const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  'sightseeing',
  'adventure',
  'culture',
  'food',
  'wellness',
  'water',
  'wildlife',
  'other',
]
const ACTIVITY_DIFFICULTIES: ActivityDifficulty[] = ['easy', 'moderate', 'challenging']

const DETAIL_FILTER_LABELS: Record<ServiceInventoryType, string> = {
  stay: 'stay type',
  vehicle: 'vehicle type',
  activity: 'category',
}

const DETAIL_FILTER_ALL_LABELS: Record<ServiceInventoryType, string> = {
  stay: 'All stay types',
  vehicle: 'All vehicle types',
  activity: 'All categories',
}

function detailOptionsFor(
  type: ServiceInventoryType,
): Array<{ value: string; label: string }> {
  if (type === 'stay') {
    return STAY_TYPES.map((value) => ({ value, label: STAY_PROPERTY_TYPE_LABELS[value] }))
  }
  if (type === 'vehicle') {
    return VEHICLE_TYPES.map((value) => ({ value, label: VEHICLE_TYPE_LABELS[value] }))
  }
  return ACTIVITY_CATEGORIES.map((value) => ({
    value,
    label: ACTIVITY_CATEGORY_LABELS[value],
  }))
}

interface ServiceFormState {
  name: string
  supplierName: string
  description: string
  status: ServiceInventoryStatus
  destination: ServiceDestination | null
  stayPropertyType: StayPropertyType
  stayStarRating: string
  checkInTime: string
  checkOutTime: string
  amenities: string[]
  stayMeals: StayMeal[]
  stayImages: string[]
  vehicleType: VehicleType
  model: string
  seatCapacity: string
  driverIncluded: boolean
  airConditioned: boolean
  vehicleImages: string[]
  activityCategory: ActivityCategory
  activityDurationHours: string
  activityDifficulty: ActivityDifficulty
  minParticipants: string
  maxParticipants: string
  inclusions: string
  activityImages: string[]
}

function formFromService(service?: ServiceInventory): ServiceFormState {
  return {
    name: service?.name ?? '',
    supplierName: service?.supplierName ?? '',
    description: service?.description ?? '',
    status: service?.status ?? 'active',
    destination: service?.destination ?? null,
    stayPropertyType: service?.stayDetails?.propertyType ?? 'hotel',
    stayStarRating:
      service?.stayDetails?.starRating !== null && service?.stayDetails?.starRating !== undefined
        ? String(service.stayDetails.starRating)
        : '',
    checkInTime: service?.stayDetails?.checkInTime ?? '14:00',
    checkOutTime: service?.stayDetails?.checkOutTime ?? '11:00',
    amenities: service?.stayDetails?.amenities ?? [],
    stayMeals: service?.stayDetails?.meals ?? [],
    stayImages: service?.stayDetails?.images ?? [],
    vehicleType: service?.vehicleDetails?.vehicleType ?? 'car',
    model: service?.vehicleDetails?.model ?? '',
    seatCapacity:
      service?.vehicleDetails?.seatCapacity !== null &&
      service?.vehicleDetails?.seatCapacity !== undefined
        ? String(service.vehicleDetails.seatCapacity)
        : '',
    driverIncluded: service?.vehicleDetails?.driverIncluded ?? false,
    airConditioned: service?.vehicleDetails?.airConditioned ?? false,
    vehicleImages: service?.vehicleDetails?.images ?? [],
    activityCategory: service?.activityDetails?.category ?? 'sightseeing',
    activityDurationHours:
      service?.activityDetails?.durationHours !== null &&
      service?.activityDetails?.durationHours !== undefined
        ? String(service.activityDetails.durationHours)
        : '',
    activityDifficulty: service?.activityDetails?.difficulty ?? 'easy',
    minParticipants: service?.activityDetails?.minParticipants
      ? String(service.activityDetails.minParticipants)
      : '1',
    maxParticipants:
      service?.activityDetails?.maxParticipants !== null &&
      service?.activityDetails?.maxParticipants !== undefined
        ? String(service.activityDetails.maxParticipants)
        : '',
    inclusions: service?.activityDetails?.inclusions.join(', ') ?? '',
    activityImages: service?.activityDetails?.images ?? [],
  }
}

function splitList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function numberOrNull(value: string): number | null {
  if (!value.trim()) {
    return null
  }
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function buildPayload(
  type: ServiceInventoryType,
  form: ServiceFormState,
): CreateServiceInventoryInput {
  const destination = form.destination
  if (!destination) {
    throw new Error('Select a destination before saving this service.')
  }

  const common = {
    type,
    name: form.name.trim(),
    supplierName: form.supplierName.trim(),
    destination: { cityId: destination.cityId },
    description: form.description.trim(),
    status: form.status,
  } satisfies CreateServiceInventoryInput

  if (type === 'stay') {
    return {
      ...common,
      stayDetails: {
        propertyType: form.stayPropertyType,
        starRating: numberOrNull(form.stayStarRating),
        checkInTime: form.checkInTime,
        checkOutTime: form.checkOutTime,
        amenities: form.amenities,
        meals: form.stayMeals,
        images: form.stayImages,
      },
    }
  }

  if (type === 'vehicle') {
    return {
      ...common,
      vehicleDetails: {
        vehicleType: form.vehicleType,
        model: form.model.trim(),
        seatCapacity: numberOrNull(form.seatCapacity),
        driverIncluded: form.driverIncluded,
        airConditioned: form.airConditioned,
        images: form.vehicleImages,
      },
    }
  }
  return {
    ...common,
    activityDetails: {
      category: form.activityCategory,
      durationHours: numberOrNull(form.activityDurationHours),
      difficulty: form.activityDifficulty,
      minParticipants: Number(form.minParticipants) || 1,
      maxParticipants: numberOrNull(form.maxParticipants),
      inclusions: splitList(form.inclusions),
      images: form.activityImages,
    },
  }
}

export function ServiceInventoryPage() {
  const { can } = useAuth()
  const canManage = can(PERMISSIONS.SERVICES_MANAGE)
  const [type, setType] = useState<ServiceInventoryType>('stay')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<ServiceInventoryStatus | ''>('')
  const [destinationId, setDestinationId] = useState('')
  const [detail, setDetail] = useState('')
  const [media, setMedia] = useState<ServiceInventoryMediaFilter | ''>('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<ServiceInventory | 'create' | null>(null)
  const debouncedSearch = useDebouncedValue(search, 300)
  const detailOptions = detailOptionsFor(type)
  const hasFilters = Boolean(
    search.trim() || destinationId || detail || media || status,
  )

  const destinationOptionsQuery = useQuery({
    queryKey: ['service-inventory', 'destination-options'],
    queryFn: listServiceInventoryDestinations,
  })

  const servicesQuery = useQuery({
    queryKey: [
      'service-inventory',
      type,
      debouncedSearch,
      status,
      destinationId,
      detail,
      media,
      page,
    ],
    queryFn: () =>
      listServiceInventory({
        type,
        q: debouncedSearch || undefined,
        status: status || undefined,
        destinationId: destinationId || undefined,
        propertyType: type === 'stay' && detail ? (detail as StayPropertyType) : undefined,
        vehicleType: type === 'vehicle' && detail ? (detail as VehicleType) : undefined,
        activityCategory:
          type === 'activity' && detail ? (detail as ActivityCategory) : undefined,
        media: media || undefined,
        page,
        limit: 20,
      }),
    placeholderData: keepPreviousData,
  })

  const changeType = (nextType: ServiceInventoryType) => {
    setType(nextType)
    setDetail('')
    setPage(1)
  }

  const clearFilters = () => {
    setSearch('')
    setDestinationId('')
    setDetail('')
    setMedia('')
    setStatus('')
    setPage(1)
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Inventory"
        title="Service Inventory"
        description="Onboard and manage the stays, vehicles, and activities that power Curiomiles trips."
        actions={
          canManage ? (
            <Button
              variant="primary"
              icon={<Plus size={16} />}
              onClick={() => setEditing('create')}
            >
              Onboard {SERVICE_TYPE_LABELS[type].toLowerCase()}
            </Button>
          ) : null
        }
      />

      <section className="panel">
        <div className="service-inventory-tabs" role="tablist" aria-label="Service types">
          {SERVICE_INVENTORY_TYPES.map((serviceType) => {
            const Icon = TYPE_ICONS[serviceType]
            return (
              <button
                type="button"
                role="tab"
                aria-selected={type === serviceType}
                className={`service-inventory-tab${type === serviceType ? ' is-active' : ''}`}
                key={serviceType}
                onClick={() => changeType(serviceType)}
              >
                <span className="service-inventory-tab-icon">
                  <Icon size={16} />
                </span>
                <span>
                  <strong>{SERVICE_TYPE_PLURALS[serviceType]}</strong>
                  <small>{SERVICE_TYPE_DESCRIPTIONS[serviceType]}</small>
                </span>
              </button>
            )
          })}
        </div>

        <div className="table-toolbar">
          <SearchInput
            placeholder={`Search ${SERVICE_TYPE_PLURALS[type].toLowerCase()}, suppliers, or destinations…`}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            aria-label="Search service inventory"
          />
          <div className="toolbar-filters">
            <select
              className="select toolbar-select toolbar-select-wide"
              value={destinationId}
              onChange={(event) => {
                setDestinationId(event.target.value)
                setPage(1)
              }}
              aria-label="Filter service inventory by destination"
            >
              <option value="">All destinations</option>
              {(destinationOptionsQuery.data ?? []).map((destination) => (
                <option value={destination.cityId} key={destination.cityId}>
                  {destination.name}
                  {destination.countryName ? `, ${destination.countryName}` : ''}
                </option>
              ))}
            </select>
            <select
              className="select toolbar-select"
              value={detail}
              onChange={(event) => {
                setDetail(event.target.value)
                setPage(1)
              }}
              aria-label={`Filter service inventory by ${DETAIL_FILTER_LABELS[type]}`}
            >
              <option value="">{DETAIL_FILTER_ALL_LABELS[type]}</option>
              {detailOptions.map((option) => (
                <option value={option.value} key={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              className="select toolbar-select"
              value={media}
              onChange={(event) => {
                setMedia(event.target.value as ServiceInventoryMediaFilter | '')
                setPage(1)
              }}
              aria-label="Filter service inventory by media"
            >
              <option value="">All media</option>
              <option value="with_media">With pictures</option>
              <option value="without_media">Without pictures</option>
            </select>
            <select
              className="select toolbar-select"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as ServiceInventoryStatus | '')
                setPage(1)
              }}
              aria-label="Filter service inventory by status"
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((value) => (
                <option value={value} key={value}>
                  {SERVICE_STATUS_LABELS[value]}
                </option>
              ))}
            </select>
            {hasFilters ? (
              <Button
                variant="ghost"
                size="sm"
                icon={<X size={13} />}
                onClick={clearFilters}
              >
                Clear filters
              </Button>
            ) : null}
          </div>
        </div>

        {servicesQuery.isError ? (
          <div className="form-alert">{errorMessage(servicesQuery.error)}</div>
        ) : null}

        {servicesQuery.isLoading ? (
          <div className="panel-loading">
            <Spinner />
          </div>
        ) : servicesQuery.data?.data.length ? (
          <>
            <div className="table-wrap">
              <table className="data-table service-inventory-table">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Details</th>
                    <th>Supplier / destination</th>
                    <th>Meals / pictures</th>
                    <th>Status</th>
                    <th>Updated</th>
                    <th className="align-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {servicesQuery.data.data.map((service) => {
                    const Icon = TYPE_ICONS[service.type]
                    const coverImage = serviceCoverImage(service)
                    return (
                      <tr key={service.id}>
                        <td>
                          <div className="service-inventory-name">
                            <span className="service-inventory-icon">
                              <Icon size={15} />
                              {coverImage ? (
                                <img
                                  className="service-inventory-thumb"
                                  src={coverImage}
                                  alt=""
                                  onError={(event) => {
                                    event.currentTarget.style.display = 'none'
                                  }}
                                />
                              ) : null}
                            </span>
                            <div>
                              <strong>{service.name}</strong>
                              <span>{service.description || SERVICE_TYPE_LABELS[service.type]}</span>
                            </div>
                          </div>
                        </td>
                      <td>
                        <span className="service-inventory-detail">
                          {serviceDetailsSummary(service)}
                        </span>
                      </td>
                      <td>
                        <div className="service-inventory-meta">
                          <strong>{service.supplierName}</strong>
                          <span>
                            <MapPin size={11} />
                            {service.destination?.name ?? 'No destination'}
                          </span>
                        </div>
                      </td>
                      <td>
                        {service.type === 'stay' && service.stayDetails ? (
                          <div className="service-inventory-price">
                            <strong>
                              {service.stayDetails.meals.length
                                ? service.stayDetails.meals
                                    .map((meal) => STAY_MEAL_LABELS[meal])
                                    .join(' · ')
                                : 'No meals selected'}
                            </strong>
                            <span>{service.stayDetails.images.length} pictures</span>
                          </div>
                        ) : (
                          <div className="service-inventory-price">
                            <strong>
                              {service.type === 'vehicle'
                                ? service.vehicleDetails?.images.length ?? 0
                                : service.activityDetails?.images.length ?? 0}{' '}
                              pictures
                            </strong>
                            <span>{SERVICE_TYPE_LABELS[service.type]} media</span>
                          </div>
                        )}
                      </td>
                      <td>
                        <Badge tone={service.status === 'active' ? 'success' : 'neutral'}>
                          {SERVICE_STATUS_LABELS[service.status]}
                        </Badge>
                      </td>
                      <td>
                        <span className="table-date">{formatDateTime(service.updatedAt)}</span>
                      </td>
                      <td className="align-right">
                        {canManage ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            icon={<Pencil size={13} />}
                            onClick={() => setEditing(service)}
                          >
                            Edit
                          </Button>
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
            <Pagination meta={{ ...servicesQuery.data.meta, page }} onPageChange={setPage} />
          </>
        ) : (
          <EmptyState
            icon={(() => {
              const Icon = TYPE_ICONS[type]
              return <Icon size={22} />
            })()}
            title={`No ${SERVICE_TYPE_PLURALS[type].toLowerCase()} onboarded`}
            description={
              hasFilters
                ? 'No inventory records match these filters.'
                : canManage
                  ? `Use “Onboard ${SERVICE_TYPE_LABELS[type].toLowerCase()}” to add the first record.`
                  : 'No inventory records match these filters.'
            }
          />
        )}
      </section>

      {editing ? (
        <ServiceFormModal
          type={editing === 'create' ? type : editing.type}
          service={editing === 'create' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  )
}

function ServiceFormModal({
  type,
  service,
  onClose,
}: {
  type: ServiceInventoryType
  service?: ServiceInventory
  onClose: () => void
}) {
  const { pushToast } = useToast()
  const queryClient = useQueryClient()
  const [form, setForm] = useState<ServiceFormState>(() => formFromService(service))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [citySearch, setCitySearch] = useState('')
  const [amenityInput, setAmenityInput] = useState('')
  const debouncedCitySearch = useDebouncedValue(citySearch, 300)
  const cityQuery = useQuery({
    queryKey: ['service-inventory', 'city-search', debouncedCitySearch],
    queryFn: () => listCities({ q: debouncedCitySearch, limit: 6 }),
    enabled: debouncedCitySearch.trim().length >= 2,
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = buildPayload(type, form)
      if (service) {
        const { type: _type, ...updatePayload } = payload
        return updateServiceInventoryItem(service.id, updatePayload)
      }
      return createServiceInventoryItem(payload)
    },
    onSuccess: () => {
      pushToast(service ? 'Service updated.' : `${SERVICE_TYPE_LABELS[type]} onboarded.`)
      void queryClient.invalidateQueries({ queryKey: ['service-inventory'] })
      onClose()
    },
    onError: (error) => pushToast(errorMessage(error), 'error'),
  })

  const update = (patch: Partial<ServiceFormState>) => {
    setForm((current) => ({ ...current, ...patch }))
  }

  const submit = () => {
    const nextErrors: Record<string, string> = {}
    if (form.name.trim().length < 2) {
      nextErrors.name = 'Service name must be at least 2 characters.'
    }
    if (form.supplierName.trim().length < 2) {
      nextErrors.supplierName = 'Supplier name must be at least 2 characters.'
    }
    if (!form.destination) {
      nextErrors.destination = 'Select a destination for this service.'
    }
    if (
      form.minParticipants &&
      form.maxParticipants &&
      Number(form.maxParticipants) < Number(form.minParticipants)
    ) {
      nextErrors.participants = 'Maximum participants must be at least the minimum.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }
    saveMutation.mutate()
  }

  const addAmenity = () => {
    const next = amenityInput.trim()
    if (!next || form.amenities.includes(next)) {
      return
    }
    update({ amenities: [...form.amenities, next] })
    setAmenityInput('')
  }

  const selectDestination = (city: {
    id: string
    name: string
    country: string
    region: string
  }) => {
    update({
      destination: {
        cityId: city.id,
        name: city.name,
        countryId: city.country,
        countryName: '',
        regionId: city.region,
        regionName: '',
      },
    })
    setCitySearch('')
  }

  return (
    <Modal
      open
      size="xl"
      title={service ? `Edit ${service.name}` : `Onboard ${SERVICE_TYPE_LABELS[type].toLowerCase()}`}
      description={SERVICE_TYPE_DESCRIPTIONS[type]}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saveMutation.isPending}>
            Cancel
          </Button>
          <Button
            variant="primary"
            icon={<Plus size={14} />}
            loading={saveMutation.isPending}
            onClick={submit}
          >
            {service ? 'Save changes' : `Onboard ${SERVICE_TYPE_LABELS[type].toLowerCase()}`}
          </Button>
        </>
      }
    >
      <div className="form-stack">
        {saveMutation.isError ? (
          <div className="form-alert">{errorMessage(saveMutation.error)}</div>
        ) : null}

        <div className="service-form-type">
          <Badge tone="accent">{SERVICE_TYPE_LABELS[type]}</Badge>
          <span>Type is fixed for this inventory record.</span>
        </div>

        <div className="form-grid two-columns">
          <Field label="Service name" htmlFor="service-name" error={errors.name} required>
            <input
              id="service-name"
              className="input"
              value={form.name}
              onChange={(event) => update({ name: event.target.value })}
              placeholder="e.g. Ocean Pearl Maldives Resort"
            />
          </Field>
          <Field
            label="Supplier name"
            htmlFor="service-supplier"
            error={errors.supplierName}
            required
          >
            <input
              id="service-supplier"
              className="input"
              value={form.supplierName}
              onChange={(event) => update({ supplierName: event.target.value })}
              placeholder="e.g. Ocean Pearl Hospitality"
            />
          </Field>
        </div>

        <Field label="Description" htmlFor="service-description">
          <textarea
            id="service-description"
            className="textarea"
            rows={3}
            value={form.description}
            onChange={(event) => update({ description: event.target.value })}
            placeholder="Describe what is included in this service."
          />
        </Field>

        <div className="service-destination-field">
          <span className="field-label">
            Destination<span className="required-mark">*</span>
          </span>
          {form.destination ? (
            <div className="service-destination-chip">
              <MapPin size={13} />
              <span>{form.destination.name}</span>
            </div>
          ) : null}
          <SearchInput
            placeholder="Search destination catalogue…"
            value={citySearch}
            onChange={(event) => setCitySearch(event.target.value)}
            aria-label="Search service destination"
          />
          {debouncedCitySearch.trim().length >= 2 ? (
            <div className="trip-city-results">
              {cityQuery.isFetching ? (
                <div className="trip-city-result-state">
                  <Spinner size="sm" label="Searching destinations" /> Searching destinations…
                </div>
              ) : cityQuery.data?.data.length ? (
                cityQuery.data.data.map((city) => (
                  <article className="trip-city-result" key={city.id}>
                    <span className="trip-city-pin">
                      <MapPin size={14} />
                    </span>
                    <div>
                      <strong>{city.name}</strong>
                      <span>{city.admin1 || city.country}</span>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Plus size={12} />}
                      onClick={() => selectDestination(city)}
                    >
                      Use
                    </Button>
                  </article>
                ))
              ) : (
                <div className="trip-city-result-state">No destinations match.</div>
              )}
            </div>
          ) : null}
          {errors.destination ? <p className="field-error">{errors.destination}</p> : null}
        </div>

        <Field label="Status" htmlFor="service-status">
          <select
            id="service-status"
            className="select"
            value={form.status}
            onChange={(event) =>
              update({ status: event.target.value as ServiceInventoryStatus })
            }
          >
            {STATUS_OPTIONS.map((value) => (
              <option value={value} key={value}>
                {SERVICE_STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </Field>

        <section className="service-form-details">
          <h3>{SERVICE_TYPE_LABELS[type]} details</h3>
          {type === 'stay' ? (
            <div className="form-stack">
              <div className="form-grid two-columns">
                <Field label="Property type" htmlFor="stay-property-type">
                  <select
                    id="stay-property-type"
                    className="select"
                    value={form.stayPropertyType}
                    onChange={(event) =>
                      update({ stayPropertyType: event.target.value as StayPropertyType })
                    }
                  >
                    {STAY_TYPES.map((value) => (
                      <option value={value} key={value}>
                        {STAY_PROPERTY_TYPE_LABELS[value]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Star rating" htmlFor="stay-star-rating">
                  <select
                    id="stay-star-rating"
                    className="select"
                    value={form.stayStarRating}
                    onChange={(event) => update({ stayStarRating: event.target.value })}
                  >
                    <option value="">Not rated</option>
                    {[1, 2, 3, 4, 5].map((stars) => (
                      <option value={stars} key={stars}>
                        {stars} star{stars === 1 ? '' : 's'}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="service-tag-field">
                <span className="field-label">Amenities</span>
                {form.amenities.length ? (
                  <div className="service-tag-list">
                    {form.amenities.map((amenity) => (
                      <span className="service-tag" key={amenity}>
                        {amenity}
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Remove ${amenity}`}
                          onClick={() =>
                            update({
                              amenities: form.amenities.filter((value) => value !== amenity),
                            })
                          }
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="service-empty-note">No amenities added yet.</span>
                )}
                <div className="service-tag-input-row">
                  <input
                    id="stay-amenity-input"
                    className="input"
                    value={amenityInput}
                    onChange={(event) => setAmenityInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        addAmenity()
                      }
                    }}
                    placeholder="Type an amenity and press Enter"
                  />
                  <Button
                    variant="secondary"
                    icon={<Plus size={13} />}
                    onClick={addAmenity}
                    disabled={!amenityInput.trim()}
                  >
                    Add
                  </Button>
                </div>
                <p className="field-hint">Each amenity is stored as a chip, not plain text.</p>
              </div>

              <div className="service-meals-field">
                <span className="field-label">Meals included</span>
                <div className="service-meal-options">
                  {(['breakfast', 'lunch', 'dinner'] as StayMeal[]).map((meal) => (
                    <label className="trip-check-row" key={meal}>
                      <input
                        type="checkbox"
                        checked={form.stayMeals.includes(meal)}
                        onChange={(event) =>
                          update({
                            stayMeals: event.target.checked
                              ? [...form.stayMeals, meal]
                              : form.stayMeals.filter((value) => value !== meal),
                          })
                        }
                      />
                      <span>
                        <strong>{STAY_MEAL_LABELS[meal]}</strong>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-grid two-columns">
                <Field label="Check-in time" htmlFor="stay-check-in">
                  <input
                    id="stay-check-in"
                    className="input"
                    type="time"
                    value={form.checkInTime}
                    onChange={(event) => update({ checkInTime: event.target.value })}
                  />
                </Field>
                <Field label="Check-out time" htmlFor="stay-check-out">
                  <input
                    id="stay-check-out"
                    className="input"
                    type="time"
                    value={form.checkOutTime}
                    onChange={(event) => update({ checkOutTime: event.target.value })}
                  />
                </Field>
              </div>

              <ServiceImagesField
                id="stay-image-input"
                label="Stay pictures"
                images={form.stayImages}
                emptyText="No pictures added yet."
                alt="Stay preview"
                onChange={(stayImages) => update({ stayImages })}
              />
            </div>
          ) : null}

          {type === 'vehicle' ? (
            <div className="form-stack">
              <div className="form-grid two-columns">
                <Field label="Vehicle type" htmlFor="vehicle-type">
                  <select
                    id="vehicle-type"
                    className="select"
                    value={form.vehicleType}
                    onChange={(event) =>
                      update({ vehicleType: event.target.value as VehicleType })
                    }
                  >
                    {VEHICLE_TYPES.map((value) => (
                      <option value={value} key={value}>
                        {VEHICLE_TYPE_LABELS[value]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Model" htmlFor="vehicle-model">
                  <input
                    id="vehicle-model"
                    className="input"
                    value={form.model}
                    onChange={(event) => update({ model: event.target.value })}
                    placeholder="e.g. Toyota HiAce"
                  />
                </Field>
              </div>
              <div className="form-grid two-columns">
                <Field label="Seat capacity" htmlFor="vehicle-seats">
                  <input
                    id="vehicle-seats"
                    className="input"
                    type="number"
                    min={1}
                    value={form.seatCapacity}
                    onChange={(event) => update({ seatCapacity: event.target.value })}
                  />
                </Field>
                <div className="service-checkboxes">
                  <label className="trip-check-row">
                    <input
                      type="checkbox"
                      checked={form.driverIncluded}
                      onChange={(event) => update({ driverIncluded: event.target.checked })}
                    />
                    <span>
                      <strong>Driver included</strong>
                    </span>
                  </label>
                  <label className="trip-check-row">
                    <input
                      type="checkbox"
                      checked={form.airConditioned}
                      onChange={(event) => update({ airConditioned: event.target.checked })}
                    />
                    <span>
                      <strong>Air conditioned</strong>
                    </span>
                  </label>
                </div>
              </div>
              <ServiceImagesField
                id="vehicle-image-input"
                label="Vehicle pictures"
                images={form.vehicleImages}
                emptyText="No vehicle pictures added yet."
                alt="Vehicle preview"
                onChange={(vehicleImages) => update({ vehicleImages })}
              />
            </div>
          ) : null}

          {type === 'activity' ? (
            <div className="form-stack">
              <div className="form-grid three-columns">
                <Field label="Category" htmlFor="activity-category">
                  <select
                    id="activity-category"
                    className="select"
                    value={form.activityCategory}
                    onChange={(event) =>
                      update({ activityCategory: event.target.value as ActivityCategory })
                    }
                  >
                    {ACTIVITY_CATEGORIES.map((value) => (
                      <option value={value} key={value}>
                        {ACTIVITY_CATEGORY_LABELS[value]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Duration (hours)" htmlFor="activity-duration">
                  <input
                    id="activity-duration"
                    className="input"
                    type="number"
                    min={0.1}
                    step={0.1}
                    value={form.activityDurationHours}
                    onChange={(event) => update({ activityDurationHours: event.target.value })}
                  />
                </Field>
                <Field label="Difficulty" htmlFor="activity-difficulty">
                  <select
                    id="activity-difficulty"
                    className="select"
                    value={form.activityDifficulty}
                    onChange={(event) =>
                      update({
                        activityDifficulty: event.target.value as ActivityDifficulty,
                      })
                    }
                  >
                    {ACTIVITY_DIFFICULTIES.map((value) => (
                      <option value={value} key={value}>
                        {ACTIVITY_DIFFICULTY_LABELS[value]}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <div className="form-grid two-columns">
                <Field label="Minimum participants" htmlFor="activity-min">
                  <input
                    id="activity-min"
                    className="input"
                    type="number"
                    min={1}
                    value={form.minParticipants}
                    onChange={(event) => update({ minParticipants: event.target.value })}
                  />
                </Field>
                <Field
                  label="Maximum participants"
                  htmlFor="activity-max"
                  error={errors.participants}
                >
                  <input
                    id="activity-max"
                    className="input"
                    type="number"
                    min={1}
                    value={form.maxParticipants}
                    onChange={(event) => update({ maxParticipants: event.target.value })}
                  />
                </Field>
              </div>
              <Field label="Inclusions" htmlFor="activity-inclusions">
                <input
                  id="activity-inclusions"
                  className="input"
                  value={form.inclusions}
                  onChange={(event) => update({ inclusions: event.target.value })}
                  placeholder="Guide, Entry ticket, Lunch"
                />
              </Field>
              <ServiceImagesField
                id="activity-image-input"
                label="Activity pictures"
                images={form.activityImages}
                emptyText="No activity pictures added yet."
                alt="Activity preview"
                onChange={(activityImages) => update({ activityImages })}
              />
            </div>
          ) : null}
        </section>
      </div>
    </Modal>
  )
}

function ServiceImagesField({
  id,
  label,
  images,
  emptyText,
  alt,
  onChange,
}: {
  id: string
  label: string
  images: string[]
  emptyText: string
  alt: string
  onChange: (images: string[]) => void
}) {
  const [input, setInput] = useState('')

  const addImage = () => {
    const next = input.trim()
    if (!next || images.includes(next)) {
      return
    }
    onChange([...images, next])
    setInput('')
  }

  return (
    <div className="service-images-field">
      <span className="field-label">{label}</span>
      {images.length ? (
        <div className="service-image-grid">
          {images.map((image) => (
            <figure className="service-image-card" key={image}>
              <img
                src={image}
                alt={alt}
                onError={(event) => {
                  event.currentTarget.style.display = 'none'
                }}
              />
              <button
                type="button"
                className="icon-button"
                aria-label={`Remove ${label.toLowerCase()}`}
                onClick={() => onChange(images.filter((value) => value !== image))}
              >
                <X size={13} />
              </button>
            </figure>
          ))}
        </div>
      ) : (
        <span className="service-empty-note">{emptyText}</span>
      )}
      <div className="service-tag-input-row">
        <input
          id={id}
          className="input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              addImage()
            }
          }}
          placeholder="Paste an image URL and press Enter"
        />
        <Button
          variant="secondary"
          icon={<ImagePlus size={13} />}
          onClick={addImage}
          disabled={!input.trim()}
        >
          Add picture
        </Button>
      </div>
      <p className="field-hint">
        Add multiple pictures now; Media Library selection can replace URL input later.
      </p>
    </div>
  )
}
