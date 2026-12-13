import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { errorMessage } from '../api/client'
import { createTrip, getTrip, updateTrip } from '../api/endpoints'
import type {
  CreateTripInput,
  Trip,
  TripCaptain,
  TripDepartureMode,
  TripDestination,
  TripItineraryDay,
  TripItineraryMode,
  TripLifecycle,
  TripOperatedBy,
  TripType,
  TripVisibility,
} from '../api/types'
import { DestinationStep } from '../components/trips/DestinationStep'
import { ContentBlockEditor } from '../components/trips/ContentBlockEditor'
import { ItineraryStep } from '../components/trips/ItineraryStep'
import { MediaStep } from '../components/trips/MediaStep'
import { ReviewsFaqStep } from '../components/trips/ReviewsFaqStep'
import { TripPreviewStep } from '../components/trips/TripPreviewStep'
import { VibeMeterStep } from '../components/trips/VibeMeterStep'
import type { TripFormState } from '../components/trips/trip-form.types'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Field } from '../components/ui/Field'
import { PageHeader } from '../components/ui/PageHeader'
import { Spinner } from '../components/ui/Spinner'
import { useToast } from '../components/ui/Toast'
import {
  TRIP_DEPARTURE_MODE_LABELS,
  TRIP_LIFECYCLE_LABELS,
  TRIP_OPERATED_BY_LABELS,
  TRIP_TYPE_LABELS,
  TRIP_VISIBILITY_LABELS,
  buildItineraryDays,
  slugifyTripTitle,
} from '../utils/trips'

const STEPS = [
  { id: 1, label: 'Product Detail' },
  { id: 2, label: 'Trip Setup' },
  { id: 3, label: 'Itinerary' },
  { id: 4, label: 'Inclusions & Exclusions' },
  { id: 5, label: 'Media' },
  { id: 6, label: 'Vibe Meter' },
  { id: 7, label: 'Reviews & FAQ' },
  { id: 8, label: 'Preview & Publish' },
]

const STEP_COPY: Record<number, string> = {
  1: 'Set the product identity, visibility, and publishing state.',
  2: 'Configure the trip code, format, and destinations from DMS.',
  3: 'Build the day-by-day itinerary around the journey shape.',
  4: 'Add the commercial inclusions and exclusions for this trip.',
  5: 'Choose desktop and mobile hero images for the trip page.',
  6: 'Set the “Is this trip for me?” vibe, rating, and FOMO badges.',
  7: 'Attach the trip captain, seed reviews, and answer common questions.',
  8: 'Review the full trip page before publishing or saving a draft.',
}

const OPERATED_BY_OPTIONS: TripOperatedBy[] = ['in_house', 'partner']
const VISIBILITY_OPTIONS: TripVisibility[] = ['public', 'internal']
const LIFECYCLE_OPTIONS: TripLifecycle[] = ['draft', 'in_review', 'published']
const TYPE_OPTIONS: TripType[] = ['community', 'customised']
const DEPARTURE_OPTIONS: TripDepartureMode[] = ['fixed_dates', 'on_request']

const EMPTY_CAPTAIN: TripCaptain = { name: '', phone: '', email: '' }

function emptyForm(): TripFormState {
  return {
    operatedBy: 'in_house',
    title: '',
    slug: '',
    summary: '',
    description: '',
    visibility: 'internal',
    lifecycle: 'draft',
    publishVersion: '1',
    tripCode: '',
    tripType: 'community',
    departureMode: 'on_request',
    destinations: [],
    startDestinationId: '',
    endDestinationId: '',
    startPoint: '',
    endPoint: '',
    itineraryMode: 'starts_on_day_1',
    durationDays: 4,
    days: buildItineraryDays('starts_on_day_1', 4, []),
    inclusions: [],
    exclusions: [],
    heroMedia: {
      desktopImageUrl: '',
      desktopImageAlt: '',
      mobileImageUrl: '',
      mobileImageAlt: '',
    },
    vibeMeter: {
      rating: 0,
      description: '',
      fomo: {
        womenTravellersInterested: false,
        seatsLeft: null,
        peopleInterested: null,
        almostBooked: false,
      },
    },
    reviews: [],
    tripCaptain: { ...EMPTY_CAPTAIN },
    faqs: [],
    content: { time: null, version: '', blocks: [] },
  }
}

function formFromTrip(trip: Trip): TripFormState {
  return {
    operatedBy: trip.operatedBy,
    title: trip.title,
    slug: trip.slug,
    summary: trip.summary,
    description: trip.description,
    visibility: trip.visibility,
    lifecycle: trip.lifecycle,
    publishVersion: trip.publishVersion,
    tripCode: trip.tripCode ?? '',
    tripType: trip.tripType,
    departureMode: trip.departureMode,
    destinations: trip.destinations,
    startDestinationId: trip.startDestinationId ?? '',
    endDestinationId: trip.endDestinationId ?? '',
    startPoint: trip.startPoint,
    endPoint: trip.endPoint,
    itineraryMode: trip.itineraryMode,
    durationDays: trip.durationDays,
    days: trip.itinerary.length
      ? trip.itinerary.map((day) => ({ ...day, components: day.components ?? [] }))
      : buildItineraryDays(trip.itineraryMode, trip.durationDays, []),
    inclusions: trip.inclusions,
    exclusions: trip.exclusions,
    heroMedia: trip.heroMedia ?? {
      desktopImageUrl: '',
      desktopImageAlt: '',
      mobileImageUrl: '',
      mobileImageAlt: '',
    },
    vibeMeter: trip.vibeMeter ?? {
      rating: 0,
      description: '',
      fomo: {
        womenTravellersInterested: false,
        seatsLeft: null,
        peopleInterested: null,
        almostBooked: false,
      },
    },
    reviews: trip.reviews ?? [],
    tripCaptain: trip.tripCaptain ?? { ...EMPTY_CAPTAIN },
    faqs: trip.faqs ?? [],
    content: trip.content ?? { time: null, version: '', blocks: [] },
  }
}

function payloadFromForm(form: TripFormState): CreateTripInput {
  return {
    operatedBy: form.operatedBy,
    title: form.title.trim(),
    slug: form.slug.trim() || slugifyTripTitle(form.title),
    summary: form.summary.trim(),
    description: form.description.trim(),
    visibility: form.visibility,
    lifecycle: form.lifecycle,
    publishVersion: form.publishVersion.trim(),
    tripCode: form.tripCode.trim() || null,
    tripType: form.tripType,
    departureMode: form.departureMode,
    destinations: form.destinations.map((destination) => ({
      cityId: destination.cityId,
      isPrimary: destination.isPrimary,
    })),
    startDestinationId: form.startDestinationId || null,
    endDestinationId: form.endDestinationId || null,
    startPoint: form.startPoint.trim(),
    endPoint: form.endPoint.trim(),
    itineraryMode: form.itineraryMode,
    durationDays: form.durationDays,
    itinerary: form.days.map((day) => ({
      id: day.id,
      kind: day.kind,
      dayNumber: day.dayNumber,
      title: day.title.trim(),
      overnightIn: day.overnightIn.trim(),
      description: day.description.trim(),
      components: day.components,
    })),
    inclusions: form.inclusions,
    exclusions: form.exclusions,
    heroMedia: form.heroMedia,
    vibeMeter: form.vibeMeter,
    reviews: form.reviews,
    tripCaptain:
      form.tripCaptain.name || form.tripCaptain.phone || form.tripCaptain.email
        ? form.tripCaptain
        : null,
    faqs: form.faqs,
    content: form.content,
  }
}

function validateForm(
  form: TripFormState,
  step: number,
  mode: 'draft' | 'continue',
): Record<string, string> {
  const errors: Record<string, string> = {}
  const slug = form.slug.trim() || slugifyTripTitle(form.title)
  if (form.title.trim().length < 2) {
    errors.title = 'Trip title must be at least 2 characters.'
  }
  if (slug.length < 2) {
    errors.slug = 'Slug must be at least 2 characters.'
  }
  if (mode === 'draft') {
    return errors
  }

  if (step === 1 && !form.publishVersion.trim()) {
    errors.publishVersion = 'Publish version is required.'
  }

  if (step === 2) {
    if (!form.tripCode.trim()) {
      errors.tripCode = 'Trip code is required.'
    }
    if (form.destinations.length === 0) {
      errors.destinations = 'Add at least one destination.'
    } else if (form.destinations.filter((destination) => destination.isPrimary).length !== 1) {
      errors.destinations = 'Mark exactly one destination as primary.'
    }
    if (!form.startDestinationId) {
      errors.startDestinationId = 'Choose a start destination.'
    }
    if (!form.endDestinationId) {
      errors.endDestinationId = 'Choose an end destination.'
    }
  }

  if (step === 3) {
    if (form.days.length === 0) {
      errors.itinerary = 'Add at least one itinerary day.'
    } else if (form.days.some((day) => !day.title.trim())) {
      errors.itinerary = 'Give every itinerary day a title before continuing.'
    }
  }

  if (step === 6 && form.vibeMeter.rating < 1) {
    errors.vibeRating = 'Choose a star rating between 1 and 5.'
  }

  return errors
}

export function TripEditorPage() {
  const { id } = useParams()
  const tripQuery = useQuery({
    queryKey: ['trips', id],
    queryFn: () => getTrip(id ?? ''),
    enabled: Boolean(id),
  })

  if (id && tripQuery.isLoading) {
    return (
      <div className="page-stack">
        <PageHeader eyebrow="Trip Catalogue" title="Loading trip" />
        <section className="panel">
          <div className="panel-loading">
            <Spinner />
          </div>
        </section>
      </div>
    )
  }

  if (id && tripQuery.isError) {
    return (
      <div className="page-stack">
        <PageHeader eyebrow="Trip Catalogue" title="Trip not available" />
        <div className="form-alert">{errorMessage(tripQuery.error)}</div>
        <div>
          <Link to="/trips" className="btn btn-secondary btn-md">
            <ArrowLeft size={15} /> Back to catalogue
          </Link>
        </div>
      </div>
    )
  }

  return <TripEditorForm key={id ?? 'new'} initialTrip={tripQuery.data} />
}

function TripEditorForm({ initialTrip }: { initialTrip?: Trip }) {
  const { pushToast } = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [productId, setProductId] = useState(initialTrip?.productId ?? '')
  const [form, setForm] = useState<TripFormState>(() =>
    initialTrip ? formFromTrip(initialTrip) : emptyForm(),
  )
  const [slugEdited, setSlugEdited] = useState(Boolean(initialTrip))
  const [step, setStep] = useState(1)
  const [maxStep, setMaxStep] = useState(initialTrip ? 8 : 1)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const saveMutation = useMutation({
    mutationFn: async (lifecycleOverride?: TripLifecycle) => {
      const payload = {
        ...payloadFromForm(form),
        lifecycle: lifecycleOverride ?? form.lifecycle,
      }
      return productId ? updateTrip(productId, payload) : createTrip(payload)
    },
  })

  const updateForm = (patch: Partial<TripFormState>) => {
    setForm((current) => ({ ...current, ...patch }))
  }

  const handleTitleChange = (value: string) => {
    setForm((current) => ({
      ...current,
      title: value,
      slug: slugEdited ? current.slug : slugifyTripTitle(value),
    }))
  }

  const addDestination = (destination: TripDestination) => {
    setForm((current) => {
      if (current.destinations.some((item) => item.cityId === destination.cityId)) {
        return current
      }
      const nextDestination = {
        ...destination,
        isPrimary: current.destinations.length === 0,
      }
      return {
        ...current,
        destinations: [...current.destinations, nextDestination],
        startDestinationId: current.startDestinationId || destination.cityId,
        endDestinationId: current.endDestinationId || destination.cityId,
      }
    })
  }

  const removeDestination = (cityId: string) => {
    setForm((current) => {
      const destinations = current.destinations.filter(
        (destination) => destination.cityId !== cityId,
      )
      if (destinations.length > 0 && !destinations.some((destination) => destination.isPrimary)) {
        destinations[0] = { ...destinations[0], isPrimary: true }
      }
      return {
        ...current,
        destinations,
        startDestinationId:
          current.startDestinationId === cityId ? '' : current.startDestinationId,
        endDestinationId: current.endDestinationId === cityId ? '' : current.endDestinationId,
      }
    })
  }

  const makePrimary = (cityId: string) => {
    setForm((current) => ({
      ...current,
      destinations: current.destinations.map((destination) => ({
        ...destination,
        isPrimary: destination.cityId === cityId,
      })),
    }))
  }

  const handleModeChange = (mode: TripItineraryMode) => {
    setForm((current) => ({
      ...current,
      itineraryMode: mode,
      days: buildItineraryDays(mode, current.durationDays, current.days),
    }))
  }

  const handleDurationChange = (durationDays: number) => {
    setForm((current) => ({
      ...current,
      durationDays,
      days: buildItineraryDays(current.itineraryMode, durationDays, current.days),
    }))
  }

  const handleDayChange = (id: string, patch: Partial<TripItineraryDay>) => {
    setForm((current) => ({
      ...current,
      days: current.days.map((day) => (day.id === id ? { ...day, ...patch } : day)),
    }))
  }

  const save = async (action: 'draft' | 'continue' | 'publish') => {
    const validationMode = action === 'draft' ? 'draft' : 'continue'
    const nextErrors =
      action === 'publish'
        ? {
            ...validateForm(form, 1, 'continue'),
            ...validateForm(form, 2, 'continue'),
            ...validateForm(form, 3, 'continue'),
            ...validateForm(form, 6, 'continue'),
          }
        : validateForm(form, step, validationMode)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      pushToast('Complete the required fields before saving.', 'error')
      return
    }

    try {
      const saved = await saveMutation.mutateAsync(
        action === 'publish' ? 'published' : action === 'draft' ? 'draft' : undefined,
      )
      setProductId(saved.productId)
      setForm(formFromTrip(saved))
      void queryClient.invalidateQueries({ queryKey: ['trips'] })

      if (action === 'draft') {
        pushToast('Trip draft saved.')
        if (step === 8) {
          navigate('/trips')
        }
        return
      }

      if (action === 'publish') {
        pushToast('Trip published to the catalogue.')
        navigate('/trips')
        return
      }

      if (step < 8) {
        setStep(step + 1)
        setMaxStep(Math.max(maxStep, step + 1))
        pushToast('Trip step saved.')
      }
    } catch (error) {
      pushToast(errorMessage(error), 'error')
    }
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Trip Catalogue"
        title={productId ? 'Edit trip' : 'New trip'}
        description="Build the trip product step by step. You can save a draft and continue later."
        actions={
          <Link to="/trips" className="btn btn-secondary btn-md">
            <ArrowLeft size={15} /> Back to catalogue
          </Link>
        }
      />

      <div className="trip-stepper" aria-label="Trip creation steps">
        {STEPS.map((entry) => (
          <button
            type="button"
            className={`trip-step-button${step === entry.id ? ' is-current' : ''}${entry.id < step ? ' is-complete' : ''}`}
            key={entry.id}
            onClick={() => setStep(entry.id)}
            disabled={entry.id > maxStep}
          >
            <span className="trip-step-number">
              {entry.id < step ? <Check size={12} /> : entry.id}
            </span>
            <span>{entry.label}</span>
          </button>
        ))}
      </div>

      <section className="panel trip-editor-panel">
        <div className="trip-editor-heading">
          <div>
            <p className="page-eyebrow">Step {step} of 8</p>
            <h2>{STEPS.find((entry) => entry.id === step)?.label}</h2>
            <p>{STEP_COPY[step]}</p>
          </div>
          <div className="trip-editor-badges">
            {productId ? <Badge tone="accent">Product saved</Badge> : null}
            <Badge tone="neutral">{TRIP_LIFECYCLE_LABELS[form.lifecycle]}</Badge>
          </div>
        </div>

        {saveMutation.isError ? (
          <div className="form-alert">{errorMessage(saveMutation.error)}</div>
        ) : null}

        {step === 1 ? (
          <div className="form-stack">
            <div className="form-grid two-columns">
              <Field label="Product ID" htmlFor="trip-product-id" hint="Generated automatically on first save.">
                <input
                  id="trip-product-id"
                  className="input"
                  value={productId || 'Generated when you save'}
                  readOnly
                />
              </Field>
              <Field label="Operated by" htmlFor="trip-operated-by">
                <select
                  id="trip-operated-by"
                  className="select"
                  value={form.operatedBy}
                  onChange={(event) =>
                    updateForm({ operatedBy: event.target.value as TripOperatedBy })
                  }
                >
                  {OPERATED_BY_OPTIONS.map((value) => (
                    <option value={value} key={value}>
                      {TRIP_OPERATED_BY_LABELS[value]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="form-grid two-columns">
              <Field label="Title" htmlFor="trip-title" error={errors.title} required>
                <input
                  id="trip-title"
                  className="input"
                  value={form.title}
                  onChange={(event) => handleTitleChange(event.target.value)}
                />
              </Field>
              <Field label="Slug" htmlFor="trip-slug" error={errors.slug} required>
                <input
                  id="trip-slug"
                  className="input"
                  value={form.slug}
                  onChange={(event) => {
                    setSlugEdited(true)
                    updateForm({ slug: event.target.value })
                  }}
                  placeholder="e.g. maldives-honeymoon-escape"
                />
              </Field>
            </div>

            <Field label="Summary" htmlFor="trip-summary">
              <textarea
                id="trip-summary"
                className="textarea"
                rows={2}
                value={form.summary}
                onChange={(event) => updateForm({ summary: event.target.value })}
              />
            </Field>

            <Field label="Description" htmlFor="trip-description">
              <textarea
                id="trip-description"
                className="textarea"
                rows={5}
                value={form.description}
                onChange={(event) => updateForm({ description: event.target.value })}
              />
            </Field>

            <section className="trip-content-block">
              <div className="crm-section-header">
                <div>
                  <h2>Content Block</h2>
                  <p>
                    Write the long-form trip content with headings, lists, checklists, quotes, and
                    dividers.
                  </p>
                </div>
              </div>
              <ContentBlockEditor
                value={form.content}
                onChange={(content) => updateForm({ content })}
              />
            </section>

            <div className="form-grid three-columns">
              <Field label="Visibility" htmlFor="trip-visibility">
                <select
                  id="trip-visibility"
                  className="select"
                  value={form.visibility}
                  onChange={(event) =>
                    updateForm({ visibility: event.target.value as TripVisibility })
                  }
                >
                  {VISIBILITY_OPTIONS.map((value) => (
                    <option value={value} key={value}>
                      {TRIP_VISIBILITY_LABELS[value]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Lifecycle" htmlFor="trip-lifecycle">
                <select
                  id="trip-lifecycle"
                  className="select"
                  value={form.lifecycle}
                  onChange={(event) =>
                    updateForm({ lifecycle: event.target.value as TripLifecycle })
                  }
                >
                  {LIFECYCLE_OPTIONS.map((value) => (
                    <option value={value} key={value}>
                      {TRIP_LIFECYCLE_LABELS[value]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Publish version"
                htmlFor="trip-publish-version"
                error={errors.publishVersion}
              >
                <input
                  id="trip-publish-version"
                  className="input"
                  value={form.publishVersion}
                  onChange={(event) => updateForm({ publishVersion: event.target.value })}
                  placeholder="e.g. 1.0"
                />
              </Field>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="form-stack">
            <div className="form-grid two-columns">
              <Field
                label="Product ID"
                htmlFor="trip-setup-product-id"
                hint="The same product id created in Product Detail."
              >
                <input
                  id="trip-setup-product-id"
                  className="input"
                  value={productId || 'Save Product Detail first'}
                  readOnly
                />
              </Field>
              <Field label="Trip code" htmlFor="trip-code" error={errors.tripCode} required>
                <input
                  id="trip-code"
                  className="input"
                  value={form.tripCode}
                  onChange={(event) => updateForm({ tripCode: event.target.value })}
                  placeholder="e.g. TRIP-MALDIVES-01"
                />
              </Field>
            </div>

            <div className="form-grid two-columns">
              <Field label="Trip type" htmlFor="trip-type">
                <select
                  id="trip-type"
                  className="select"
                  value={form.tripType}
                  onChange={(event) =>
                    updateForm({ tripType: event.target.value as TripType })
                  }
                >
                  {TYPE_OPTIONS.map((value) => (
                    <option value={value} key={value}>
                      {TRIP_TYPE_LABELS[value]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Departure mode" htmlFor="trip-departure-mode">
                <select
                  id="trip-departure-mode"
                  className="select"
                  value={form.departureMode}
                  onChange={(event) =>
                    updateForm({ departureMode: event.target.value as TripDepartureMode })
                  }
                >
                  {DEPARTURE_OPTIONS.map((value) => (
                    <option value={value} key={value}>
                      {TRIP_DEPARTURE_MODE_LABELS[value]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <DestinationStep
              destinations={form.destinations}
              startDestinationId={form.startDestinationId}
              endDestinationId={form.endDestinationId}
              startPoint={form.startPoint}
              endPoint={form.endPoint}
              errors={errors}
              onAdd={addDestination}
              onRemove={removeDestination}
              onPrimary={makePrimary}
              onStartDestination={(value) => updateForm({ startDestinationId: value })}
              onEndDestination={(value) => updateForm({ endDestinationId: value })}
              onStartPoint={(value) => updateForm({ startPoint: value })}
              onEndPoint={(value) => updateForm({ endPoint: value })}
            />
          </div>
        ) : null}

        {step === 3 ? (
          <ItineraryStep
            mode={form.itineraryMode}
            durationDays={form.durationDays}
            days={form.days}
            destinations={form.destinations}
            errors={errors}
            onModeChange={handleModeChange}
            onDurationChange={handleDurationChange}
            onDayChange={handleDayChange}
          />
        ) : null}

        {step === 4 ? (
          <div className="trip-list-editors">
            <StringListEditor
              title="Inclusions"
              description="What is included in the trip price."
              placeholder="Add an inclusion"
              items={form.inclusions}
              onChange={(inclusions) => updateForm({ inclusions })}
            />
            <StringListEditor
              title="Exclusions"
              description="What travellers should expect to pay separately."
              placeholder="Add an exclusion"
              items={form.exclusions}
              onChange={(exclusions) => updateForm({ exclusions })}
            />
          </div>
        ) : null}

        {step === 5 ? (
          <MediaStep
            media={form.heroMedia}
            onChange={(patch) =>
              updateForm({ heroMedia: { ...form.heroMedia, ...patch } })
            }
          />
        ) : null}

        {step === 6 ? (
          <VibeMeterStep
            vibeMeter={form.vibeMeter}
            errors={errors}
            onChange={(patch) =>
              updateForm({ vibeMeter: { ...form.vibeMeter, ...patch } })
            }
          />
        ) : null}

        {step === 7 ? (
          <ReviewsFaqStep
            reviews={form.reviews}
            tripCaptain={form.tripCaptain}
            faqs={form.faqs}
            onReviewsChange={(reviews) => updateForm({ reviews })}
            onCaptainChange={(tripCaptain) => updateForm({ tripCaptain })}
            onFaqsChange={(faqs) => updateForm({ faqs })}
          />
        ) : null}

        {step === 8 ? <TripPreviewStep form={form} productId={productId} /> : null}

        <div className="trip-editor-footer">
          <div>
            {step > 1 ? (
              <Button
                variant="ghost"
                icon={<ArrowLeft size={14} />}
                onClick={() => setStep(step - 1)}
                disabled={saveMutation.isPending}
              >
                Back
              </Button>
            ) : null}
          </div>
          <div className="trip-editor-actions">
            <Button
              variant="secondary"
              icon={<Save size={14} />}
              onClick={() => void save('draft')}
              loading={saveMutation.isPending}
            >
              Save as Draft
            </Button>
            {step < 8 ? (
              <Button
                variant="primary"
                icon={<ArrowRight size={14} />}
                onClick={() => void save('continue')}
                loading={saveMutation.isPending}
              >
                Continue
              </Button>
            ) : (
              <Button
                variant="primary"
                icon={<Check size={14} />}
                onClick={() => void save('publish')}
                loading={saveMutation.isPending}
              >
                Publish trip
              </Button>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

function StringListEditor({
  title,
  description,
  placeholder,
  items,
  onChange,
}: {
  title: string
  description: string
  placeholder: string
  items: string[]
  onChange: (items: string[]) => void
}) {
  const [value, setValue] = useState('')

  const add = () => {
    const next = value.trim()
    if (!next) {
      return
    }
    onChange([...items, next])
    setValue('')
  }

  return (
    <section className="trip-list-editor">
      <div className="crm-section-header">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <span className="panel-icon">
          <FileText size={17} />
        </span>
      </div>
      <div className="trip-list-add">
        <input
          className="input"
          value={value}
          placeholder={placeholder}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              add()
            }
          }}
        />
        <Button
          variant="secondary"
          icon={<Plus size={14} />}
          onClick={add}
          disabled={!value.trim()}
        >
          Add
        </Button>
      </div>
      {items.length ? (
        <ol className="trip-list-items">
          {items.map((item, index) => (
            <li key={`${item}-${index}`}>
              <span>{item}</span>
              <button
                type="button"
                className="icon-button"
                aria-label={`Remove ${item}`}
                onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
              >
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <div className="trip-empty-inline">No {title.toLowerCase()} added yet.</div>
      )}
    </section>
  )
}
