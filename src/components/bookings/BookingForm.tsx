import { useQuery } from '@tanstack/react-query'
import { CalendarDays, Minus, Plane, Plus, Trash2, UsersRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { listTripBatches } from '../../api/endpoints'
import type {
  AddLeadBookingInput,
  BookingAddOnService,
  BookingDeductibleService,
  FreshLead,
  LeadBookingKind,
  Trip,
  TripBatch,
  TripCostingLine,
} from '../../api/types'
import { formatTripBatchRange } from '../../utils/trips'
import { TripPicker } from '../trips/TripPicker'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'

const COUNTRY_CODES = ['+91', '+1', '+44', '+971', '+65', '+61', '+49', '+33']

const ADD_ON_SERVICES: BookingAddOnService[] = [
  'single_room_sharing',
  'double_room_sharing',
  'visa',
  'travel_insurance',
  'early_check_in',
  'other',
]

const ADD_ON_LABELS: Record<BookingAddOnService, string> = {
  single_room_sharing: 'Single Room Sharing',
  double_room_sharing: 'Double Room Sharing',
  visa: 'Visa',
  travel_insurance: 'Travel Insurance',
  early_check_in: 'Early Check In',
  other: 'Others',
}

const DEDUCTIBLE_SERVICES: BookingDeductibleService[] = ['base_package']
const DEDUCTIBLE_LABELS: Record<BookingDeductibleService, string> = {
  base_package: 'Service of Base Package',
}

const TRIP_STEPS = [
  { key: 'trip', label: 'Trip & Dates' },
  { key: 'travellers', label: 'Travellers' },
  { key: 'addons', label: 'Add-ons' },
  { key: 'deductibles', label: 'Deductibles' },
  { key: 'payment', label: 'Payment details' },
]

const SERVICE_STEPS = [
  { key: 'booking', label: 'Booking details' },
  { key: 'payment', label: 'Payment details' },
]

interface TravellerDraft {
  name: string
  email: string
  mobileCountryCode: string
  mobileNumber: string
  whatsappNumber: string
}

interface AddOnDraft {
  id: string
  service: BookingAddOnService
  travellers: number
  costToUsPerPerson: string
  sellingAmountPerPerson: string
  discountPerPerson: string
  notes: string
}

interface DeductibleDraft {
  id: string
  service: BookingDeductibleService
  travellers: number
  sellingPricePerPerson: string
  costToUsPerPerson: string
  notes: string
}

const currency = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

function formatMoney(value: number): string {
  return `₹${currency.format(value)}`
}

function optionalNumber(value: string): number | null {
  const normalized = value.trim()
  if (!normalized) {
    return null
  }
  const parsed = Number(normalized)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
}

function amountIsValid(value: string): boolean {
  return !value.trim() || optionalNumber(value) !== null
}

function newAddOn(): AddOnDraft {
  return {
    id: crypto.randomUUID(),
    service: 'single_room_sharing',
    travellers: 1,
    costToUsPerPerson: '',
    sellingAmountPerPerson: '',
    discountPerPerson: '',
    notes: '',
  }
}

function newDeductible(): DeductibleDraft {
  return {
    id: crypto.randomUUID(),
    service: 'base_package',
    travellers: 1,
    sellingPricePerPerson: '',
    costToUsPerPerson: '',
    notes: '',
  }
}

export function BookingForm({
  lead,
  pending,
  error,
  canSubmit,
  onSubmit,
}: {
  lead: FreshLead
  pending: boolean
  error?: string
  canSubmit: boolean
  onSubmit: (input: AddLeadBookingInput) => void
}) {
  const [kind, setKind] = useState<LeadBookingKind>('trip')
  const [step, setStep] = useState(0)
  const [submitArmed, setSubmitArmed] = useState(false)
  const armTimer = useRef<number | null>(null)
  const [trip, setTrip] = useState<Trip | null>(null)
  const [batchId, setBatchId] = useState('')
  const [pricingLineId, setPricingLineId] = useState('')
  const [title, setTitle] = useState('')
  const [destination, setDestination] = useState(lead.leadInfo.destination)
  const [travellers, setTravellers] = useState(2)
  const [discountPerPerson, setDiscountPerPerson] = useState('')
  const [primaryTraveller, setPrimaryTraveller] = useState<TravellerDraft>({
    name: '',
    email: '',
    mobileCountryCode: '+91',
    mobileNumber: '',
    whatsappNumber: '',
  })
  const [addOnsEnabled, setAddOnsEnabled] = useState(false)
  const [addOns, setAddOns] = useState<AddOnDraft[]>([])
  const [deductiblesEnabled, setDeductiblesEnabled] = useState(false)
  const [deductibles, setDeductibles] = useState<DeductibleDraft[]>([])
  const [manualStartDate, setManualStartDate] = useState('')
  const [manualEndDate, setManualEndDate] = useState('')
  const [serviceType, setServiceType] = useState('')
  const [serviceDate, setServiceDate] = useState('')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState('')

  const batchesQuery = useQuery({
    queryKey: ['trip-batches', trip?.productId, 'booking'],
    queryFn: () => listTripBatches(trip?.productId ?? ''),
    enabled: Boolean(trip),
  })
  const batches: TripBatch[] = batchesQuery.data ?? []
  const selectedBatch =
    batches.find((batch) => batch.id === batchId) ?? batches[0] ?? null
  const hasBatches = batches.length > 0
  const batchDatesPending = Boolean(trip) && batchesQuery.isLoading
  const pricingLines: TripCostingLine[] = selectedBatch?.lines ?? []
  const selectedPricing =
    pricingLines.find((line) => line.id === pricingLineId) ?? pricingLines[0] ?? null

  const steps = kind === 'trip' ? TRIP_STEPS : SERVICE_STEPS
  const currentStep = steps[Math.min(step, steps.length - 1)]
  const isLastStep = step >= steps.length - 1

  // The final button replaces "Next" in the same spot, so arm it only after the
  // payment step has been visible for a moment. This prevents the second click
  // of a double-click on "Next" from submitting the booking.
  const goToStep = (nextStep: number) => {
    const boundedStep = Math.max(0, Math.min(nextStep, steps.length - 1))
    setStep(boundedStep)
    if (armTimer.current !== null) {
      window.clearTimeout(armTimer.current)
      armTimer.current = null
    }
    setSubmitArmed(false)
    if (boundedStep === steps.length - 1) {
      armTimer.current = window.setTimeout(() => {
        armTimer.current = null
        setSubmitArmed(true)
      }, 500)
    }
  }

  useEffect(
    () => () => {
      if (armTimer.current !== null) {
        window.clearTimeout(armTimer.current)
      }
    },
    [],
  )

  const changeKind = (nextKind: LeadBookingKind) => {
    setKind(nextKind)
    goToStep(0)
    setFormError('')
  }

  const selectTrip = (nextTrip: Trip | null) => {
    setTrip(nextTrip)
    setBatchId('')
    setPricingLineId('')
    if (nextTrip) {
      setTitle(nextTrip.title)
      const primaryDestination = nextTrip.destinations.find(
        (item) => item.isPrimary,
      )
      if (primaryDestination) {
        setDestination(primaryDestination.name)
      }
    }
  }

  const activeAddOns = kind === 'trip' && addOnsEnabled ? addOns : []
  const activeDeductibles =
    kind === 'trip' && deductiblesEnabled ? deductibles : []

  const baseSelling =
    ((selectedPricing?.cost ?? 0) - (optionalNumber(discountPerPerson) ?? 0)) * travellers
  const baseCostToUs = (selectedPricing?.costToUs ?? 0) * travellers
  const addOnSelling = activeAddOns.reduce(
    (sum, addOn) =>
      sum +
      ((optionalNumber(addOn.sellingAmountPerPerson) ?? 0) -
        (optionalNumber(addOn.discountPerPerson) ?? 0)) *
        addOn.travellers,
    0,
  )
  const addOnCostToUs = activeAddOns.reduce(
    (sum, addOn) =>
      sum + (optionalNumber(addOn.costToUsPerPerson) ?? 0) * addOn.travellers,
    0,
  )
  const deductibleSelling = activeDeductibles.reduce(
    (sum, deductible) =>
      sum + (optionalNumber(deductible.sellingPricePerPerson) ?? 0) * deductible.travellers,
    0,
  )
  const deductibleCostToUs = activeDeductibles.reduce(
    (sum, deductible) =>
      sum + (optionalNumber(deductible.costToUsPerPerson) ?? 0) * deductible.travellers,
    0,
  )
  const totalSelling =
    baseSelling + addOnSelling - deductibleSelling
  const totalCostToUs =
    baseCostToUs + addOnCostToUs - deductibleCostToUs
  const margin = totalSelling - totalCostToUs

  const submit = () => {
    if (title.trim().length < 2) {
      setFormError('Give the booking a name with at least 2 characters.')
      return
    }
    if (kind === 'trip') {
      if (!primaryTraveller.name.trim()) {
        setFormError('Enter the primary traveller name.')
        return
      }
      if (
        primaryTraveller.email.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(primaryTraveller.email.trim())
      ) {
        setFormError('Enter a valid primary traveller email.')
        return
      }
      const invalidLine = [...addOns, ...deductibles].some((line) => {
        if ('sellingAmountPerPerson' in line) {
          return (
            !amountIsValid(line.costToUsPerPerson) ||
            !amountIsValid(line.sellingAmountPerPerson) ||
            !amountIsValid(line.discountPerPerson)
          )
        }
        return (
          !amountIsValid(line.sellingPricePerPerson) ||
          !amountIsValid(line.costToUsPerPerson)
        )
      })
      if (invalidLine || !amountIsValid(discountPerPerson)) {
        setFormError('Enter valid non-negative amounts for pricing lines.')
        return
      }
      if (manualStartDate && manualEndDate && manualEndDate < manualStartDate) {
        setFormError('End date must be on or after the start date.')
        return
      }
    }

    setFormError('')
    onSubmit({
      kind,
      tripId: kind === 'trip' ? trip?.productId ?? null : null,
      title: title.trim(),
      destination: destination.trim(),
      travellers: kind === 'trip' ? travellers : null,
      startDate:
        kind === 'trip'
          ? hasBatches
            ? selectedBatch?.startDate ?? null
            : manualStartDate || null
          : null,
      endDate:
        kind === 'trip'
          ? hasBatches
            ? selectedBatch?.endDate ?? null
            : manualEndDate || null
          : null,
      serviceType: kind === 'service' ? serviceType || null : null,
      serviceDate: kind === 'service' ? serviceDate || null : null,
      notes: notes.trim(),
      primaryTraveller: kind === 'trip' ? { ...primaryTraveller } : null,
      pricing:
        kind === 'trip' && selectedPricing
          ? {
              lineId: selectedPricing.id,
              label: selectedPricing.label,
              costToUs: selectedPricing.costToUs,
              baseCost: selectedPricing.baseCost,
              slashedCost: selectedPricing.slashedCost,
              cost: selectedPricing.cost,
            }
          : null,
      discountPerPerson:
        kind === 'trip' ? optionalNumber(discountPerPerson) : null,
      addOns:
        kind === 'trip'
          ? activeAddOns.map((addOn) => ({
              id: addOn.id,
              service: addOn.service,
              travellers: addOn.travellers,
              costToUsPerPerson: optionalNumber(addOn.costToUsPerPerson),
              sellingAmountPerPerson: optionalNumber(addOn.sellingAmountPerPerson),
              discountPerPerson: optionalNumber(addOn.discountPerPerson),
              notes: addOn.notes.trim(),
            }))
          : [],
      deductibles:
        kind === 'trip'
          ? activeDeductibles.map((deductible) => ({
              id: deductible.id,
              service: deductible.service,
              travellers: deductible.travellers,
              sellingPricePerPerson: optionalNumber(deductible.sellingPricePerPerson),
              costToUsPerPerson: optionalNumber(deductible.costToUsPerPerson),
              notes: deductible.notes.trim(),
            }))
          : [],
    })
  }

  const updatePrimaryTraveller = (patch: Partial<TravellerDraft>) => {
    setPrimaryTraveller((current) => ({ ...current, ...patch }))
  }

  const toggleAddOns = (enabled: boolean) => {
    setAddOnsEnabled(enabled)
    if (enabled && addOns.length === 0) {
      setAddOns([newAddOn()])
    }
  }

  const toggleDeductibles = (enabled: boolean) => {
    setDeductiblesEnabled(enabled)
    if (enabled && deductibles.length === 0) {
      setDeductibles([newDeductible()])
    }
  }

  return (
    <form
      className="form-stack booking-form"
      onSubmit={(event) => {
        event.preventDefault()
        if (!isLastStep || !submitArmed || pending) {
          return
        }
        submit()
      }}
    >
      <div className="trip-stepper booking-stepper" aria-label="Booking steps">
        {steps.map((entry, index) => (
          <button
            type="button"
            key={entry.key}
            className={`trip-step-button${step === index ? ' is-current' : ''}${index < step ? ' is-complete' : ''}`}
            onClick={() => goToStep(index)}
          >
            <span className="trip-step-number">
              {index < step ? '✓' : index + 1}
            </span>
            <span>{entry.label}</span>
          </button>
        ))}
      </div>

      {error ? <div className="form-alert">{error}</div> : null}
      {formError ? <div className="form-alert">{formError}</div> : null}

      {step === 0 ? (
        <div className="view-switch booking-kind-switch" aria-label="Booking type">
          <button
            type="button"
            className={`view-switch-btn${kind === 'trip' ? ' is-active' : ''}`}
            aria-pressed={kind === 'trip'}
            onClick={() => changeKind('trip')}
          >
            <Plane size={14} />
            Book a Trip
          </button>
          <button
            type="button"
            className={`view-switch-btn${kind === 'service' ? ' is-active' : ''}`}
            aria-pressed={kind === 'service'}
            onClick={() => changeKind('service')}
          >
            <CalendarDays size={14} />
            Book Services
          </button>
        </div>
      ) : null}

      {currentStep?.key === 'trip' ? (
        <>
          <TripPicker
            selected={trip}
            onSelect={selectTrip}
            label="Map to trip (optional)"
          />

          {trip ? (
            batchDatesPending ? (
              <p className="field-hint">Loading departure batches…</p>
            ) : hasBatches ? (
              <div className="form-grid two-columns">
                <Field label="Departure batch" htmlFor="booking-batch">
                  <select
                    id="booking-batch"
                    className="select"
                    value={selectedBatch?.id ?? ''}
                    onChange={(event) => {
                      setBatchId(event.target.value)
                      setPricingLineId('')
                    }}
                  >
                    {batches.map((batch) => (
                      <option value={batch.id} key={batch.id}>
                        {formatTripBatchRange(batch)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Pricing option" htmlFor="booking-pricing">
                  <select
                    id="booking-pricing"
                    className="select"
                    value={selectedPricing?.id ?? ''}
                    onChange={(event) => setPricingLineId(event.target.value)}
                  >
                    {pricingLines.length ? (
                      pricingLines.map((line) => (
                        <option value={line.id} key={line.id}>
                          {line.label}
                        </option>
                      ))
                    ) : (
                      <option value="">No costing lines on this batch</option>
                    )}
                  </select>
                </Field>
              </div>
            ) : (
              <div className="form-grid two-columns">
                <Field label="Start date" htmlFor="booking-manual-start">
                  <input
                    id="booking-manual-start"
                    className="input"
                    type="date"
                    value={manualStartDate}
                    onChange={(event) => setManualStartDate(event.target.value)}
                  />
                </Field>
                <Field label="End date" htmlFor="booking-manual-end">
                  <input
                    id="booking-manual-end"
                    className="input"
                    type="date"
                    value={manualEndDate}
                    onChange={(event) => setManualEndDate(event.target.value)}
                  />
                </Field>
              </div>
            )
          ) : null}

          {trip ? (
            <p className="field-hint">
              {batchDatesPending
                ? 'Loading departure batches…'
                : hasBatches
                  ? 'Booking dates come from the selected departure batch.'
                  : 'This trip has no departure batches yet; enter the start and end dates manually.'}
            </p>
          ) : null}

          <div className="form-grid two-columns">
            <Field label="Booking name" htmlFor="booking-title" required>
              <input
                id="booking-title"
                className="input"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
            <Field label="Destination" htmlFor="booking-destination">
              <input
                id="booking-destination"
                className="input"
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
              />
            </Field>
          </div>
        </>
      ) : null}

      {currentStep?.key === 'booking' ? (
        <>
          <div className="form-grid two-columns">
            <Field label="Service booking name" htmlFor="booking-service-title" required>
              <input
                id="booking-service-title"
                className="input"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
            <Field label="Destination" htmlFor="booking-service-destination">
              <input
                id="booking-service-destination"
                className="input"
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
              />
            </Field>
          </div>
          <div className="form-grid two-columns">
            <Field label="Service type" htmlFor="booking-service-type">
              <select
                id="booking-service-type"
                className="select"
                value={serviceType}
                onChange={(event) => setServiceType(event.target.value)}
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
            <Field label="Service date" htmlFor="booking-service-date">
              <input
                id="booking-service-date"
                className="input"
                type="date"
                value={serviceDate}
                onChange={(event) => setServiceDate(event.target.value)}
              />
            </Field>
          </div>
        </>
      ) : null}

      {currentStep?.key === 'travellers' ? (
        <>
          <div className="form-grid two-columns">
            <Field label="Travellers" htmlFor="booking-travellers">
              <NumberStepper
                value={travellers}
                min={1}
                max={100}
                label="Travellers"
                onChange={setTravellers}
              />
            </Field>
            <Field
              label="Discount per person"
              htmlFor="booking-discount"
              hint="Discount the seller can offer per traveller."
            >
              <input
                id="booking-discount"
                className="input"
                type="number"
                min={0}
                step="0.01"
                value={discountPerPerson}
                onChange={(event) => setDiscountPerPerson(event.target.value)}
              />
            </Field>
          </div>

          <section className="booking-section">
            <div className="crm-section-header">
              <div>
                <h2>Primary Traveller</h2>
                <p>Lead traveller contact details for this booking.</p>
              </div>
              <UsersRound size={18} className="muted" />
            </div>
            <div className="form-grid two-columns">
              <Field label="Name" htmlFor="primary-traveller-name" required>
                <input
                  id="primary-traveller-name"
                  className="input"
                  value={primaryTraveller.name}
                  onChange={(event) =>
                    updatePrimaryTraveller({ name: event.target.value })
                  }
                />
              </Field>
              <Field label="Email" htmlFor="primary-traveller-email">
                <input
                  id="primary-traveller-email"
                  className="input"
                  type="email"
                  value={primaryTraveller.email}
                  onChange={(event) =>
                    updatePrimaryTraveller({ email: event.target.value })
                  }
                />
              </Field>
            </div>
            <div className="form-grid two-columns">
              <Field label="Mobile number" htmlFor="primary-traveller-mobile">
                <div className="booking-phone-row">
                  <select
                    className="select booking-country-code"
                    value={primaryTraveller.mobileCountryCode}
                    onChange={(event) =>
                      updatePrimaryTraveller({
                        mobileCountryCode: event.target.value,
                      })
                    }
                    aria-label="Mobile country code"
                  >
                    {COUNTRY_CODES.map((code) => (
                      <option value={code} key={code}>
                        {code}
                      </option>
                    ))}
                  </select>
                  <input
                    id="primary-traveller-mobile"
                    className="input"
                    value={primaryTraveller.mobileNumber}
                    onChange={(event) =>
                      updatePrimaryTraveller({ mobileNumber: event.target.value })
                    }
                  />
                </div>
              </Field>
              <Field label="WhatsApp number" htmlFor="primary-traveller-whatsapp">
                <input
                  id="primary-traveller-whatsapp"
                  className="input"
                  value={primaryTraveller.whatsappNumber}
                  onChange={(event) =>
                    updatePrimaryTraveller({ whatsappNumber: event.target.value })
                  }
                />
              </Field>
            </div>
          </section>
        </>
      ) : null}

      {currentStep?.key === 'addons' ? (
        <section className="booking-section">
          <label className="trip-check-row booking-toggle-row">
            <input
              type="checkbox"
              checked={addOnsEnabled}
              onChange={(event) => toggleAddOns(event.target.checked)}
            />
            <span>
              <strong>Enable add-ons</strong>
              <small>Add extra services to this booking.</small>
            </span>
          </label>

          {addOnsEnabled ? (
            <div className="booking-lines">
              {addOns.map((addOn, index) => (
                <div className="booking-line-card" key={addOn.id}>
                  <div className="booking-line-head">
                    <strong>Add-on {index + 1}</strong>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Remove add-on"
                      onClick={() =>
                        setAddOns((current) =>
                          current.filter((item) => item.id !== addOn.id),
                        )
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="form-grid two-columns">
                    <Field label="Service" htmlFor={`addon-service-${addOn.id}`}>
                      <select
                        id={`addon-service-${addOn.id}`}
                        className="select"
                        value={addOn.service}
                        onChange={(event) =>
                          setAddOns((current) =>
                            current.map((item) =>
                              item.id === addOn.id
                                ? {
                                    ...item,
                                    service: event.target.value as BookingAddOnService,
                                  }
                                : item,
                            ),
                          )
                        }
                      >
                        {ADD_ON_SERVICES.map((service) => (
                          <option value={service} key={service}>
                            {ADD_ON_LABELS[service]}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Travellers" htmlFor={`addon-travellers-${addOn.id}`}>
                      <NumberStepper
                        value={addOn.travellers}
                        min={1}
                        max={1_000}
                        label={`Add-on ${index + 1} travellers`}
                        onChange={(value) =>
                          setAddOns((current) =>
                            current.map((item) =>
                              item.id === addOn.id
                                ? { ...item, travellers: value }
                                : item,
                            ),
                          )
                        }
                      />
                    </Field>
                  </div>
                  <div className="form-grid three-columns">
                    <Field
                      label="Cost to us / person"
                      htmlFor={`addon-cost-${addOn.id}`}
                    >
                      <input
                        id={`addon-cost-${addOn.id}`}
                        className="input"
                        type="number"
                        min={0}
                        step="0.01"
                        value={addOn.costToUsPerPerson}
                        onChange={(event) =>
                          setAddOns((current) =>
                            current.map((item) =>
                              item.id === addOn.id
                                ? {
                                    ...item,
                                    costToUsPerPerson: event.target.value,
                                  }
                                : item,
                            ),
                          )
                        }
                      />
                    </Field>
                    <Field
                      label="Selling amount / person"
                      htmlFor={`addon-selling-${addOn.id}`}
                    >
                      <input
                        id={`addon-selling-${addOn.id}`}
                        className="input"
                        type="number"
                        min={0}
                        step="0.01"
                        value={addOn.sellingAmountPerPerson}
                        onChange={(event) =>
                          setAddOns((current) =>
                            current.map((item) =>
                              item.id === addOn.id
                                ? {
                                    ...item,
                                    sellingAmountPerPerson: event.target.value,
                                  }
                                : item,
                            ),
                          )
                        }
                      />
                    </Field>
                    <Field
                      label="Discount / person"
                      htmlFor={`addon-discount-${addOn.id}`}
                    >
                      <input
                        id={`addon-discount-${addOn.id}`}
                        className="input"
                        type="number"
                        min={0}
                        step="0.01"
                        value={addOn.discountPerPerson}
                        onChange={(event) =>
                          setAddOns((current) =>
                            current.map((item) =>
                              item.id === addOn.id
                                ? { ...item, discountPerPerson: event.target.value }
                                : item,
                            ),
                          )
                        }
                      />
                    </Field>
                  </div>
                  <Field
                    label="Remarks / notes (optional)"
                    htmlFor={`addon-notes-${addOn.id}`}
                  >
                    <input
                      id={`addon-notes-${addOn.id}`}
                      className="input"
                      value={addOn.notes}
                      onChange={(event) =>
                        setAddOns((current) =>
                          current.map((item) =>
                            item.id === addOn.id
                              ? { ...item, notes: event.target.value }
                              : item,
                          ),
                        )
                      }
                    />
                  </Field>
                </div>
              ))}
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={<Plus size={13} />}
                onClick={() => setAddOns((current) => [...current, newAddOn()])}
              >
                Add another add-on
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {currentStep?.key === 'deductibles' ? (
        <section className="booking-section">
          <label className="trip-check-row booking-toggle-row">
            <input
              type="checkbox"
              checked={deductiblesEnabled}
              onChange={(event) => toggleDeductibles(event.target.checked)}
            />
            <span>
              <strong>Enable deductibles</strong>
              <small>Record deductions against the base package.</small>
            </span>
          </label>

          {deductiblesEnabled ? (
            <div className="booking-lines">
              {deductibles.map((deductible, index) => (
                <div className="booking-line-card" key={deductible.id}>
                  <div className="booking-line-head">
                    <strong>Deductible {index + 1}</strong>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Remove deductible"
                      onClick={() =>
                        setDeductibles((current) =>
                          current.filter((item) => item.id !== deductible.id),
                        )
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="form-grid two-columns">
                    <Field
                      label="Service"
                      htmlFor={`deductible-service-${deductible.id}`}
                    >
                      <select
                        id={`deductible-service-${deductible.id}`}
                        className="select"
                        value={deductible.service}
                        onChange={(event) =>
                          setDeductibles((current) =>
                            current.map((item) =>
                              item.id === deductible.id
                                ? {
                                    ...item,
                                    service: event.target
                                      .value as BookingDeductibleService,
                                  }
                                : item,
                            ),
                          )
                        }
                      >
                        {DEDUCTIBLE_SERVICES.map((service) => (
                          <option value={service} key={service}>
                            {DEDUCTIBLE_LABELS[service]}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field
                      label="Travellers"
                      htmlFor={`deductible-travellers-${deductible.id}`}
                    >
                      <NumberStepper
                        value={deductible.travellers}
                        min={1}
                        max={1_000}
                        label={`Deductible ${index + 1} travellers`}
                        onChange={(value) =>
                          setDeductibles((current) =>
                            current.map((item) =>
                              item.id === deductible.id
                                ? { ...item, travellers: value }
                                : item,
                            ),
                          )
                        }
                      />
                    </Field>
                  </div>
                  <div className="form-grid two-columns">
                    <Field
                      label="Selling price / person"
                      htmlFor={`deductible-selling-${deductible.id}`}
                    >
                      <input
                        id={`deductible-selling-${deductible.id}`}
                        className="input"
                        type="number"
                        min={0}
                        step="0.01"
                        value={deductible.sellingPricePerPerson}
                        onChange={(event) =>
                          setDeductibles((current) =>
                            current.map((item) =>
                              item.id === deductible.id
                                ? {
                                    ...item,
                                    sellingPricePerPerson: event.target.value,
                                  }
                                : item,
                            ),
                          )
                        }
                      />
                    </Field>
                    <Field
                      label="Cost to us / person"
                      htmlFor={`deductible-cost-${deductible.id}`}
                    >
                      <input
                        id={`deductible-cost-${deductible.id}`}
                        className="input"
                        type="number"
                        min={0}
                        step="0.01"
                        value={deductible.costToUsPerPerson}
                        onChange={(event) =>
                          setDeductibles((current) =>
                            current.map((item) =>
                              item.id === deductible.id
                                ? { ...item, costToUsPerPerson: event.target.value }
                                : item,
                            ),
                          )
                        }
                      />
                    </Field>
                  </div>
                  <Field
                    label="Remarks / notes (optional)"
                    htmlFor={`deductible-notes-${deductible.id}`}
                  >
                    <input
                      id={`deductible-notes-${deductible.id}`}
                      className="input"
                      value={deductible.notes}
                      onChange={(event) =>
                        setDeductibles((current) =>
                          current.map((item) =>
                            item.id === deductible.id
                              ? { ...item, notes: event.target.value }
                              : item,
                          ),
                        )
                      }
                    />
                  </Field>
                </div>
              ))}
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={<Plus size={13} />}
                onClick={() =>
                  setDeductibles((current) => [...current, newDeductible()])
                }
              >
                Add another deductible
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {currentStep?.key === 'payment' ? (
        <>
          <section className="booking-section">
            <div className="crm-section-header">
              <div>
                <h2>Payment details</h2>
                <p>Review the booking summary and selling calculation before creating it.</p>
              </div>
            </div>
            {kind === 'trip' ? (
              <>
                {selectedPricing ? (
                  <div className="booking-pricing-grid">
                    <div>
                      <span>Cost to us</span>
                      <strong>{formatMoney(selectedPricing.costToUs ?? 0)}</strong>
                    </div>
                    <div>
                      <span>Base cost</span>
                      <strong>{formatMoney(selectedPricing.baseCost ?? 0)}</strong>
                    </div>
                    <div>
                      <span>Slashed cost</span>
                      <strong>{formatMoney(selectedPricing.slashedCost ?? 0)}</strong>
                    </div>
                    <div>
                      <span>Cost</span>
                      <strong>{formatMoney(selectedPricing.cost ?? 0)}</strong>
                    </div>
                  </div>
                ) : null}
                <div className="booking-summary">
              <div className="booking-summary-table-wrap">
                <table className="data-table booking-summary-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Travellers</th>
                      <th>Selling / person</th>
                      <th>Discount / person</th>
                      <th>Selling total</th>
                      <th>Cost total</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <strong>
                          {selectedPricing?.label ?? 'Base package'}
                        </strong>
                      </td>
                      <td>{travellers}</td>
                      <td>{formatMoney(selectedPricing?.cost ?? 0)}</td>
                      <td>{formatMoney(optionalNumber(discountPerPerson) ?? 0)}</td>
                      <td>{formatMoney(baseSelling)}</td>
                      <td>{formatMoney(baseCostToUs)}</td>
                    </tr>
                    {activeAddOns.map((addOn) => {
                      const selling =
                        ((optionalNumber(addOn.sellingAmountPerPerson) ?? 0) -
                          (optionalNumber(addOn.discountPerPerson) ?? 0)) *
                        addOn.travellers
                      return (
                        <tr key={addOn.id}>
                          <td>
                            <strong>{ADD_ON_LABELS[addOn.service]}</strong>
                            <span>Add-on</span>
                          </td>
                          <td>{addOn.travellers}</td>
                          <td>
                            {formatMoney(
                              optionalNumber(addOn.sellingAmountPerPerson) ?? 0,
                            )}
                          </td>
                          <td>
                            {formatMoney(
                              optionalNumber(addOn.discountPerPerson) ?? 0,
                            )}
                          </td>
                          <td>{formatMoney(selling)}</td>
                          <td>
                            {formatMoney(
                              (optionalNumber(addOn.costToUsPerPerson) ?? 0) *
                                addOn.travellers,
                            )}
                          </td>
                        </tr>
                      )
                    })}
                    {activeDeductibles.map((deductible) => (
                      <tr key={deductible.id}>
                        <td>
                          <strong>{DEDUCTIBLE_LABELS[deductible.service]}</strong>
                          <span>Deductible</span>
                        </td>
                        <td>{deductible.travellers}</td>
                        <td>
                          {formatMoney(
                            optionalNumber(deductible.sellingPricePerPerson) ?? 0,
                          )}
                        </td>
                        <td>—</td>
                        <td>
                          {formatMoney(
                            -(
                              (optionalNumber(deductible.sellingPricePerPerson) ??
                                0) * deductible.travellers
                            ),
                          )}
                        </td>
                        <td>
                          {formatMoney(
                            -(
                              (optionalNumber(deductible.costToUsPerPerson) ??
                                0) * deductible.travellers
                            ),
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="booking-summary-totals">
                <div>
                  <span>Total selling</span>
                  <strong>{formatMoney(totalSelling)}</strong>
                </div>
                <div>
                  <span>Total cost to us</span>
                  <strong>{formatMoney(totalCostToUs)}</strong>
                </div>
                <div>
                  <span>Margin</span>
                  <strong>{formatMoney(margin)}</strong>
                </div>
              </div>
                </div>
              </>
            ) : (
              <div className="booking-summary-totals">
                <div>
                  <span>Booking</span>
                  <strong>{title || '—'}</strong>
                </div>
                <div>
                  <span>Service</span>
                  <strong>{serviceType || '—'}</strong>
                </div>
                <div>
                  <span>Service date</span>
                  <strong>{serviceDate || '—'}</strong>
                </div>
              </div>
            )}
          </section>

          <Field label="Remarks / notes (optional)" htmlFor="booking-notes">
            <textarea
              id="booking-notes"
              className="textarea"
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </Field>
        </>
      ) : null}

      <div className="booking-step-actions">
        <div>
          {step > 0 ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => goToStep(step - 1)}
              disabled={pending}
            >
              Back
            </Button>
          ) : null}
        </div>
        <div className="booking-step-actions-right">
          {!isLastStep ? (
            <Button
              type="button"
              variant="primary"
              icon={<Plus size={14} />}
              onClick={() => goToStep(step + 1)}
            >
              Next
            </Button>
          ) : (
            <Button
              type="submit"
              variant="primary"
              icon={<Plus size={14} />}
              loading={pending}
              disabled={!canSubmit || !submitArmed || pending}
            >
              Create booking
            </Button>
          )}
        </div>
      </div>
    </form>
  )
}

function NumberStepper({
  value,
  onChange,
  min = 1,
  max = 1_000,
  label,
}: {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  label: string
}) {
  return (
    <div className="number-stepper" role="group" aria-label={label}>
      <button
        type="button"
        className="icon-button"
        aria-label={`Decrease ${label}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        <Minus size={14} />
      </button>
      <span className="number-stepper-value">{value}</span>
      <button
        type="button"
        className="icon-button"
        aria-label={`Increase ${label}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        <Plus size={14} />
      </button>
    </div>
  )
}
