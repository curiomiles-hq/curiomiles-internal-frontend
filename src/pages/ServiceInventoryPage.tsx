import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  BedDouble,
  Bus,
  Car,
  ImagePlus,
  MapPin,
  Pencil,
  Plus,
  Ticket,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'

import { errorMessage } from '../api/client'
import {
  createServiceInventoryItem,
  listCities,
  listServiceInventory,
  updateServiceInventoryItem,
} from '../api/endpoints'
import type {
  ActivityCategory,
  ActivityDifficulty,
  CreateServiceInventoryInput,
  ServiceDestination,
  ServiceInventory,
  ServiceInventoryStatus,
  ServiceInventoryType,
  ServiceRateUnit,
  StayMeal,
  StayPropertyType,
  TransportMode,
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
import { formatValue } from '../utils/crm'
import {
  ACTIVITY_CATEGORY_LABELS,
  ACTIVITY_DIFFICULTY_LABELS,
  RATE_UNIT_LABELS,
  SERVICE_INVENTORY_TYPES,
  SERVICE_STATUS_LABELS,
  SERVICE_TYPE_DESCRIPTIONS,
  SERVICE_TYPE_LABELS,
  SERVICE_TYPE_PLURALS,
  STAY_MEAL_LABELS,
  STAY_PROPERTY_TYPE_LABELS,
  TRANSPORT_MODE_LABELS,
  VEHICLE_TYPE_LABELS,
  defaultRateUnit,
  serviceDetailsSummary,
} from '../utils/services'

const TYPE_ICONS: Record<ServiceInventoryType, typeof BedDouble> = {
  stay: BedDouble,
  transport: Bus,
  vehicle: Car,
  activity: Ticket,
}

const STATUS_OPTIONS: ServiceInventoryStatus[] = ['active', 'inactive']
const RATE_OPTIONS: ServiceRateUnit[] = [
  'per_night',
  'per_transfer',
  'per_day',
  'per_person',
  'per_group',
]
const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED']
const STAY_TYPES: StayPropertyType[] = [
  'hotel',
  'resort',
  'villa',
  'homestay',
  'apartment',
  'guesthouse',
  'other',
]
const TRANSPORT_MODES: TransportMode[] = [
  'airport_transfer',
  'rail',
  'bus',
  'ferry',
  'private_transfer',
  'other',
]
const VEHICLE_TYPES: VehicleType[] = ['car', 'suv', 'van', 'coach', 'bus', 'other']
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

interface ServiceFormState {
  name: string
  supplierName: string
  description: string
  currency: string
  basePrice: string
  rateUnit: ServiceRateUnit
  status: ServiceInventoryStatus
  destination: ServiceDestination | null
  stayPropertyType: StayPropertyType
  stayStarRating: string
  checkInTime: string
  checkOutTime: string
  amenities: string[]
  stayMeals: StayMeal[]
  stayImages: string[]
  transportMode: TransportMode
  origin: string
  destinationPoint: string
  transportDurationHours: string
  transportCapacity: string
  vehicleType: VehicleType
  model: string
  registrationNumber: string
  seatCapacity: string
  driverIncluded: boolean
  airConditioned: boolean
  activityCategory: ActivityCategory
  activityDurationHours: string
  activityDifficulty: ActivityDifficulty
  minParticipants: string
  maxParticipants: string
  inclusions: string
}

function formFromService(service?: ServiceInventory, type?: ServiceInventoryType): ServiceFormState {
  return {
    name: service?.name ?? '',
    supplierName: service?.supplierName ?? '',
    description: service?.description ?? '',
    currency: service?.currency ?? 'INR',
    basePrice: service?.basePrice !== null && service?.basePrice !== undefined ? String(service.basePrice) : '',
    rateUnit: service?.rateUnit ?? defaultRateUnit(type ?? 'stay'),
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
    transportMode: service?.transportDetails?.mode ?? 'airport_transfer',
    origin: service?.transportDetails?.origin ?? '',
    destinationPoint: service?.transportDetails?.destinationPoint ?? '',
    transportDurationHours:
      service?.transportDetails?.durationHours !== null &&
      service?.transportDetails?.durationHours !== undefined
        ? String(service.transportDetails.durationHours)
        : '',
    transportCapacity:
      service?.transportDetails?.capacity !== null &&
      service?.transportDetails?.capacity !== undefined
        ? String(service.transportDetails.capacity)
        : '',
    vehicleType: service?.vehicleDetails?.vehicleType ?? 'car',
    model: service?.vehicleDetails?.model ?? '',
    registrationNumber: service?.vehicleDetails?.registrationNumber ?? '',
    seatCapacity:
      service?.vehicleDetails?.seatCapacity !== null &&
      service?.vehicleDetails?.seatCapacity !== undefined
        ? String(service.vehicleDetails.seatCapacity)
        : '',
    driverIncluded: service?.vehicleDetails?.driverIncluded ?? false,
    airConditioned: service?.vehicleDetails?.airConditioned ?? false,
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
  const common = {
    type,
    name: form.name.trim(),
    supplierName: form.supplierName.trim(),
    destination: form.destination ? { cityId: form.destination.cityId } : null,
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

  const pricedCommon = {
    ...common,
    basePrice: numberOrNull(form.basePrice),
    currency: form.currency,
    rateUnit: form.rateUnit,
  } satisfies CreateServiceInventoryInput

  if (type === 'transport') {
    return {
      ...pricedCommon,
      transportDetails: {
        mode: form.transportMode,
        origin: form.origin.trim(),
        destinationPoint: form.destinationPoint.trim(),
        durationHours: numberOrNull(form.transportDurationHours),
        capacity: numberOrNull(form.transportCapacity),
      },
    }
  }
  if (type === 'vehicle') {
    return {
      ...pricedCommon,
      vehicleDetails: {
        vehicleType: form.vehicleType,
        model: form.model.trim(),
        registrationNumber: form.registrationNumber.trim(),
        seatCapacity: numberOrNull(form.seatCapacity),
        driverIncluded: form.driverIncluded,
        airConditioned: form.airConditioned,
      },
    }
  }
  return {
    ...pricedCommon,
    activityDetails: {
      category: form.activityCategory,
      durationHours: numberOrNull(form.activityDurationHours),
      difficulty: form.activityDifficulty,
      minParticipants: Number(form.minParticipants) || 1,
      maxParticipants: numberOrNull(form.maxParticipants),
      inclusions: splitList(form.inclusions),
    },
  }
}

export function ServiceInventoryPage() {
  const { can } = useAuth()
  const canManage = can(PERMISSIONS.SERVICES_MANAGE)
  const [type, setType] = useState<ServiceInventoryType>('stay')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<ServiceInventoryStatus | ''>('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<ServiceInventory | 'create' | null>(null)
  const debouncedSearch = useDebouncedValue(search, 300)

  const servicesQuery = useQuery({
    queryKey: ['service-inventory', type, debouncedSearch, status, page],
    queryFn: () =>
      listServiceInventory({
        type,
        q: debouncedSearch || undefined,
        status: status || undefined,
        page,
        limit: 20,
      }),
    placeholderData: keepPreviousData,
  })

  const changeType = (nextType: ServiceInventoryType) => {
    setType(nextType)
    setPage(1)
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Inventory"
        title="Service Inventory"
        description="Onboard and manage the stays, transport, vehicles, and activities that power Curiomiles trips."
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
                    <th>{type === 'stay' ? 'Meals / pictures' : 'Pricing'}</th>
                    <th>Status</th>
                    <th>Updated</th>
                    <th className="align-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {servicesQuery.data.data.map((service) => (
                    <tr key={service.id}>
                      <td>
                        <div className="service-inventory-name">
                          <span className="service-inventory-icon">
                            {(() => {
                              const Icon = TYPE_ICONS[service.type]
                              return <Icon size={15} />
                            })()}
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
                              {service.basePrice !== null
                                ? `${service.currency} ${formatValue(service.basePrice)}`
                                : 'On request'}
                            </strong>
                            <span>{RATE_UNIT_LABELS[service.rateUnit]}</span>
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
                  ))}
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
              canManage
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
  const [form, setForm] = useState<ServiceFormState>(() => formFromService(service, type))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [citySearch, setCitySearch] = useState('')
  const [amenityInput, setAmenityInput] = useState('')
  const [stayImageInput, setStayImageInput] = useState('')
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

  const rateOptions = useMemo(() => RATE_OPTIONS, [])

  const submit = () => {
    const nextErrors: Record<string, string> = {}
    if (form.name.trim().length < 2) {
      nextErrors.name = 'Service name must be at least 2 characters.'
    }
    if (form.supplierName.trim().length < 2) {
      nextErrors.supplierName = 'Supplier name must be at least 2 characters.'
    }
    if (type !== 'stay' && !/^[A-Za-z]{3}$/.test(form.currency.trim())) {
      nextErrors.currency = 'Use a three-letter currency code.'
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

  const addStayImage = () => {
    const next = stayImageInput.trim()
    if (!next || form.stayImages.includes(next)) {
      return
    }
    update({ stayImages: [...form.stayImages, next] })
    setStayImageInput('')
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
          <span className="field-label">Destination (optional)</span>
          {form.destination ? (
            <div className="service-destination-chip">
              <MapPin size={13} />
              <span>{form.destination.name}</span>
              <button
                type="button"
                className="icon-button"
                aria-label="Remove destination"
                onClick={() => update({ destination: null })}
              >
                <X size={13} />
              </button>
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
        </div>

        {type !== 'stay' ? (
          <div className="form-grid three-columns">
            <Field label="Base price" htmlFor="service-base-price">
              <input
                id="service-base-price"
                className="input"
                inputMode="decimal"
                value={form.basePrice}
                onChange={(event) => update({ basePrice: event.target.value })}
                placeholder="Leave blank for on request"
              />
            </Field>
            <Field
              label="Currency"
              htmlFor="service-currency"
              error={errors.currency}
              required
            >
              <select
                id="service-currency"
                className="select"
                value={form.currency}
                onChange={(event) => update({ currency: event.target.value })}
              >
                {CURRENCIES.map((currency) => (
                  <option value={currency} key={currency}>
                    {currency}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Rate unit" htmlFor="service-rate-unit">
              <select
                id="service-rate-unit"
                className="select"
                value={form.rateUnit}
                onChange={(event) =>
                  update({ rateUnit: event.target.value as ServiceRateUnit })
                }
              >
                {rateOptions.map((rateUnit) => (
                  <option value={rateUnit} key={rateUnit}>
                    {RATE_UNIT_LABELS[rateUnit]}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        ) : null}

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

              <div className="service-images-field">
                <span className="field-label">Stay pictures</span>
                {form.stayImages.length ? (
                  <div className="service-image-grid">
                    {form.stayImages.map((image) => (
                      <figure className="service-image-card" key={image}>
                        <img
                          src={image}
                          alt="Stay preview"
                          onError={(event) => {
                            event.currentTarget.style.display = 'none'
                          }}
                        />
                        <button
                          type="button"
                          className="icon-button"
                          aria-label="Remove stay picture"
                          onClick={() =>
                            update({
                              stayImages: form.stayImages.filter((value) => value !== image),
                            })
                          }
                        >
                          <X size={13} />
                        </button>
                      </figure>
                    ))}
                  </div>
                ) : (
                  <span className="service-empty-note">No pictures added yet.</span>
                )}
                <div className="service-tag-input-row">
                  <input
                    id="stay-image-input"
                    className="input"
                    value={stayImageInput}
                    onChange={(event) => setStayImageInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        addStayImage()
                      }
                    }}
                    placeholder="Paste an image URL and press Enter"
                  />
                  <Button
                    variant="secondary"
                    icon={<ImagePlus size={13} />}
                    onClick={addStayImage}
                    disabled={!stayImageInput.trim()}
                  >
                    Add picture
                  </Button>
                </div>
                <p className="field-hint">
                  Add multiple pictures now; Media Library selection can replace URL input later.
                </p>
              </div>
            </div>
          ) : null}

          {type === 'transport' ? (
            <div className="form-stack">
              <div className="form-grid two-columns">
                <Field label="Transport mode" htmlFor="transport-mode">
                  <select
                    id="transport-mode"
                    className="select"
                    value={form.transportMode}
                    onChange={(event) =>
                      update({ transportMode: event.target.value as TransportMode })
                    }
                  >
                    {TRANSPORT_MODES.map((value) => (
                      <option value={value} key={value}>
                        {TRANSPORT_MODE_LABELS[value]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Capacity" htmlFor="transport-capacity">
                  <input
                    id="transport-capacity"
                    className="input"
                    type="number"
                    min={1}
                    value={form.transportCapacity}
                    onChange={(event) => update({ transportCapacity: event.target.value })}
                  />
                </Field>
              </div>
              <div className="form-grid three-columns">
                <Field label="Origin" htmlFor="transport-origin">
                  <input
                    id="transport-origin"
                    className="input"
                    value={form.origin}
                    onChange={(event) => update({ origin: event.target.value })}
                    placeholder="e.g. Airport"
                  />
                </Field>
                <Field label="Destination point" htmlFor="transport-destination">
                  <input
                    id="transport-destination"
                    className="input"
                    value={form.destinationPoint}
                    onChange={(event) => update({ destinationPoint: event.target.value })}
                    placeholder="e.g. City hotels"
                  />
                </Field>
                <Field label="Duration (hours)" htmlFor="transport-duration">
                  <input
                    id="transport-duration"
                    className="input"
                    type="number"
                    min={0.1}
                    step={0.1}
                    value={form.transportDurationHours}
                    onChange={(event) =>
                      update({ transportDurationHours: event.target.value })
                    }
                  />
                </Field>
              </div>
            </div>
          ) : null}

          {type === 'vehicle' ? (
            <div className="form-stack">
              <div className="form-grid three-columns">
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
                <Field label="Registration number" htmlFor="vehicle-registration">
                  <input
                    id="vehicle-registration"
                    className="input"
                    value={form.registrationNumber}
                    onChange={(event) => update({ registrationNumber: event.target.value })}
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
            </div>
          ) : null}
        </section>
      </div>
    </Modal>
  )
}
