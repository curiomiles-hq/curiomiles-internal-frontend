import { ArrowLeft, RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { ApiError, errorMessage } from '@/api/client'
import { getProduct, updateProductItinerary } from '@/api/products'
import { ItineraryTierContentEditor } from '@/components/product/itinerary-tier-content'
import {
  ProductDraftStatus,
  type DraftSaveState,
} from '@/components/product/product-draft-status'
import { ProductStepperCard } from '@/components/product/product-stepper-card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import {
  clearProductDraft,
  productDraftKey,
  readProductDraft,
  writeProductDraft,
} from '@/lib/product-draft'
import { cn } from '@/lib/utils'
import {
  PRODUCT_ITINERARY_START_END_OPTIONS,
  PRODUCT_PACKAGE_TIER_LABELS,
  itineraryTimelinePreview,
  selectedProductPackageTiers,
  type Product,
  type ProductItinerary,
  type ProductItineraryDay,
  type ProductItineraryDayKind,
  type ProductItineraryPayload,
  type ProductItineraryStartEndType,
  type ProductItineraryTierContent,
  type ProductLifecycle,
  type ProductPackageTier,
} from './product-data'

interface ItineraryFormState {
  startEndType: '' | ProductItineraryStartEndType
  numberOfDays: number
  days: ProductItineraryDay[]
}

function emptyTierContent(): ProductItineraryTierContent {
  return { items: [] }
}

function emptyTiers(): Record<ProductPackageTier, ProductItineraryTierContent> {
  return {
    budget: emptyTierContent(),
    standard: emptyTierContent(),
    premium: emptyTierContent(),
  }
}

function dayKey(kind: ProductItineraryDayKind, dayNumber: number | null): string {
  if (kind === 'start') return 'start-day'
  if (kind === 'end') return 'end-day'
  return `day-${dayNumber}`
}

function createEmptyDay(kind: ProductItineraryDayKind, dayNumber: number | null): ProductItineraryDay {
  return {
    key: dayKey(kind, dayNumber),
    kind,
    dayNumber,
    title: kind === 'start' ? 'Start Day' : kind === 'end' ? 'End Day' : '',
    overnightDestinationId: null,
    overnightDestinationName: null,
    description: '',
    tiers: emptyTiers(),
  }
}

function cloneTierContent(content: ProductItineraryTierContent): ProductItineraryTierContent {
  return {
    items: content.items.map((item) =>
      item.type === 'meals' ? { ...item, meals: [...item.meals] } : { ...item },
    ),
  }
}

function cloneDay(day: ProductItineraryDay): ProductItineraryDay {
  return {
    key: day.key,
    kind: day.kind,
    dayNumber: day.dayNumber,
    title: day.title,
    overnightDestinationId: day.overnightDestinationId,
    overnightDestinationName: day.overnightDestinationName,
    description: day.description,
    tiers: {
      budget: cloneTierContent(day.tiers.budget),
      standard: cloneTierContent(day.tiers.standard),
      premium: cloneTierContent(day.tiers.premium),
    },
  }
}

function hasOvernightStart(type: ProductItineraryStartEndType): boolean {
  return type === 'overnight_start' || type === 'overnight_start_end_day'
}

function hasEndDay(type: ProductItineraryStartEndType): boolean {
  return type === 'starts_day_1_end_day' || type === 'overnight_start_end_day'
}

function buildDays(
  type: ProductItineraryStartEndType,
  regularDays: number,
  existing: ProductItineraryDay[],
): ProductItineraryDay[] {
  const existingByKey = new Map(existing.map((day) => [day.key, day]))
  const result: ProductItineraryDay[] = []
  if (hasOvernightStart(type)) {
    result.push(existingByKey.get('start-day') ?? createEmptyDay('start', null))
  }
  for (let dayNumber = 1; dayNumber <= regularDays; dayNumber += 1) {
    const key = dayKey('day', dayNumber)
    result.push(existingByKey.get(key) ?? createEmptyDay('day', dayNumber))
  }
  if (hasEndDay(type)) {
    result.push(existingByKey.get('end-day') ?? createEmptyDay('end', null))
  }
  return result
}

function sanitizeDaysForDestinations(
  days: ProductItineraryDay[],
  destinations: Array<{ id: string; name: string }>,
): ProductItineraryDay[] {
  const nameById = new Map(destinations.map((destination) => [destination.id, destination.name]))
  return days.map((day) => {
    const next = cloneDay(day)
    if (next.overnightDestinationId && nameById.has(next.overnightDestinationId)) {
      next.overnightDestinationName = nameById.get(next.overnightDestinationId) ?? null
    } else {
      next.overnightDestinationId = null
      next.overnightDestinationName = null
    }
    return next
  })
}

function formFromItinerary(
  itinerary: ProductItinerary | null,
  destinations: Array<{ id: string; name: string }>,
): ItineraryFormState {
  if (!itinerary) {
    return { startEndType: '', numberOfDays: 4, days: [] }
  }
  const regularDays = Math.max(
    1,
    itinerary.days.filter((day) => day.kind === 'day').length,
  )
  return {
    startEndType: itinerary.startEndType,
    numberOfDays: regularDays,
    days: sanitizeDaysForDestinations(itinerary.days, destinations),
  }
}

function toTierPayload(content: ProductItineraryTierContent) {
  return {
    items: content.items.map((item) => {
      switch (item.type) {
        case 'stay':
          return { type: 'stay' as const, stayId: item.stayId }
        case 'transfer':
          return {
            type: 'transfer' as const,
            startDestinationId: item.startDestinationId,
            startName: item.startName,
            endDestinationId: item.endDestinationId,
            endName: item.endName,
            mode: item.mode,
          }
        case 'activity':
          return {
            type: 'activity' as const,
            activityId: item.activityId,
            leisure: item.leisure,
          }
        case 'note':
          return { type: 'note' as const, note: item.note }
        case 'meals':
          return { type: 'meals' as const, meals: [...item.meals] }
      }
    }),
  }
}

function toPayload(form: ItineraryFormState): ProductItineraryPayload {
  return {
    startEndType: form.startEndType as ProductItineraryStartEndType,
    days: form.days.map((day) => ({
      kind: day.kind,
      dayNumber: day.dayNumber,
      title: day.title.trim(),
      overnightDestinationId: day.overnightDestinationId,
      description: day.description.trim(),
      tiers: {
        budget: toTierPayload(day.tiers.budget),
        standard: toTierPayload(day.tiers.standard),
        premium: toTierPayload(day.tiers.premium),
      },
    })),
  }
}

function dayHeading(day: ProductItineraryDay): string {
  if (day.kind === 'start') return 'Start Day'
  if (day.kind === 'end') return 'End Day'
  return `Day ${day.dayNumber}`
}

export function ProductItineraryPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [product, setProduct] = useState<Product | null>(null)
  const [lifecycle, setLifecycle] = useState<ProductLifecycle>('draft')
  const [form, setForm] = useState<ItineraryFormState>(() => ({
    startEndType: '',
    numberOfDays: 4,
    days: [],
  }))
  const [activeTiers, setActiveTiers] = useState<Record<string, ProductPackageTier>>({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [saveState, setSaveState] = useState<DraftSaveState>('idle')
  const [saveErrorDetail, setSaveErrorDetail] = useState<string | null>(null)

  const formRef = useRef(form)
  const productRef = useRef<Product | null>(null)
  const editVersionRef = useRef(0)
  const draftLoadedRef = useRef(false)
  const saveTimerRef = useRef<number | null>(null)
  const saveQueueRef = useRef<Promise<boolean>>(Promise.resolve(true))

  useEffect(() => {
    formRef.current = form
  }, [form])

  useEffect(() => {
    editVersionRef.current += 1
  }, [form])

  useEffect(() => {
    if (!id) {
      setLoading(false)
      setLoadError('Product not found.')
      return
    }
    const controller = new AbortController()
    let cancelled = false
    draftLoadedRef.current = false
    setLoading(true)
    setLoadError(null)
    getProduct(id, controller.signal)
      .then((loaded) => {
        if (cancelled) return
        setProduct(loaded)
        productRef.current = loaded
        setLifecycle(loaded.lifecycle)
        const baseForm = formFromItinerary(loaded.itinerary, loaded.destinations)
        const draftKey = productDraftKey(id, 'itinerary')
        const draft = readProductDraft<ItineraryFormState>(draftKey)
        let restored = false
        if (
          draft &&
          typeof draft === 'object' &&
          Array.isArray(draft.days) &&
          typeof draft.startEndType === 'string'
        ) {
          const startEndType =
            draft.startEndType === '' ||
            PRODUCT_ITINERARY_START_END_OPTIONS.some(
              (option) => option.value === draft.startEndType,
            )
              ? draft.startEndType
              : ''
          const restoredForm: ItineraryFormState = {
            startEndType,
            numberOfDays: Number.isFinite(draft.numberOfDays)
              ? Math.min(60, Math.max(1, draft.numberOfDays))
              : baseForm.numberOfDays,
            days: sanitizeDaysForDestinations(draft.days, loaded.destinations),
          }
          setForm(restoredForm)
          draftLoadedRef.current = true
          setDirty(true)
          setSaveState('local')
          setSavedNotice('Restored unsaved itinerary changes.')
          restored = true
        }
        if (!restored) {
          setForm(baseForm)
          draftLoadedRef.current = true
          setDirty(false)
          setSaveState('idle')
          setSavedNotice(null)
        }
        setFieldErrors({})
        setFormError(null)
        setSaveErrorDetail(null)
      })
      .catch((loadFailure: unknown) => {
        if (cancelled) return
        if (loadFailure instanceof DOMException && loadFailure.name === 'AbortError') return
        setLoadError(errorMessage(loadFailure))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [id, reloadToken])

  const selectedTiers = selectedProductPackageTiers(product)

  const tierLabel = (tier: ProductPackageTier): string =>
    product?.packages.find((pkg) => pkg.tier === tier)?.displayName ||
    PRODUCT_PACKAGE_TIER_LABELS[tier]

  const tierLabels: Record<ProductPackageTier, string> = {
    budget: tierLabel('budget'),
    standard: tierLabel('standard'),
    premium: tierLabel('premium'),
  }

  const markDirty = () => {
    setDirty(true)
    setSavedNotice(null)
    setFormError(null)
    setSaveState((current) => (current === 'saving' ? current : 'local'))
  }

  const copyDayFrom = (
    dayKey: string,
    targetTier: ProductPackageTier,
    sourceTier: ProductPackageTier,
  ) => {
    setForm((current) => ({
      ...current,
      days: current.days.map((day) =>
        day.key === dayKey
          ? {
              ...day,
              tiers: {
                ...day.tiers,
                [targetTier]: cloneTierContent(day.tiers[sourceTier]),
              },
            }
          : day,
      ),
    }))
    markDirty()
  }

  const copyAllDaysFrom = (
    targetTier: ProductPackageTier,
    sourceTier: ProductPackageTier,
  ) => {
    setForm((current) => ({
      ...current,
      days: current.days.map((day) => ({
        ...day,
        tiers: {
          ...day.tiers,
          [targetTier]: cloneTierContent(day.tiers[sourceTier]),
        },
      })),
    }))
    markDirty()
  }

  const handleStartEndTypeChange = (value: ProductItineraryStartEndType) => {
    setForm((current) => ({
      ...current,
      startEndType: value,
      days: buildDays(value, current.numberOfDays, current.days),
    }))
    markDirty()
    setFieldErrors((current) => {
      const next = { ...current }
      delete next.startEndType
      delete next.days
      return next
    })
  }

  const handleDaysCountChange = (raw: string) => {
    const parsed = Number.parseInt(raw, 10)
    const nextCount = Number.isFinite(parsed) ? Math.min(60, Math.max(1, parsed)) : 1
    setForm((current) => ({
      ...current,
      numberOfDays: nextCount,
      days: current.startEndType
        ? buildDays(current.startEndType, nextCount, current.days)
        : current.days,
    }))
    markDirty()
  }

  const updateDay = (key: string, patch: Partial<ProductItineraryDay>) => {
    setForm((current) => ({
      ...current,
      days: current.days.map((day) => (day.key === key ? { ...day, ...patch } : day)),
    }))
    markDirty()
    setFieldErrors((current) => {
      const next = { ...current }
      delete next[`title-${key}`]
      delete next[`overnight-${key}`]
      delete next[`description-${key}`]
      return next
    })
  }

  const updateDayTier = (
    key: string,
    tier: ProductPackageTier,
    content: ProductItineraryTierContent,
  ) => {
    setForm((current) => ({
      ...current,
      days: current.days.map((day) =>
        day.key === key
          ? { ...day, tiers: { ...day.tiers, [tier]: content } }
          : day,
      ),
    }))
    markDirty()
  }

  const validateForm = (formState: ItineraryFormState): Record<string, string> => {
    const errors: Record<string, string> = {}
    if (!formState.startEndType) {
      errors.startEndType = 'Choose how this trip starts and ends.'
      return errors
    }
    if (formState.days.length === 0) {
      errors.days = 'Add at least one day.'
      return errors
    }
    const allowedDestinations = new Set(
      (productRef.current?.destinations ?? []).map((destination) => destination.id),
    )
    for (const day of formState.days) {
      const title = day.title.trim()
      if (title.length < 1 || title.length > 160) {
        errors[`title-${day.key}`] = 'Day title is required (max 160 characters).'
      }
      if (
        day.overnightDestinationId &&
        !allowedDestinations.has(day.overnightDestinationId)
      ) {
        errors[`overnight-${day.key}`] =
          'Choose a destination from the product destinations.'
      }
      if (day.description.trim().length > 2000) {
        errors[`description-${day.key}`] = 'Description must be 2000 characters or fewer.'
      }
    }
    return errors
  }

  const performSave = async (options: { silent: boolean }): Promise<boolean> => {
    if (!id) return false
    const snapshot = formRef.current
    const versionAtStart = editVersionRef.current
    const errors = validateForm(snapshot)
    if (Object.keys(errors).length > 0) {
      if (!options.silent) {
        setFieldErrors(errors)
        setFormError(
          errors.startEndType ?? 'Please fix the highlighted fields before saving.',
        )
      }
      setSaveState('local')
      return false
    }
    setSaveState('saving')
    setSaveErrorDetail(null)
    if (!options.silent) setSaving(true)
    try {
      const updated = await updateProductItinerary(id, toPayload(snapshot))
      productRef.current = updated
      setProduct(updated)
      setLifecycle(updated.lifecycle)
      if (editVersionRef.current === versionAtStart) {
        setDirty(false)
        clearProductDraft(productDraftKey(id, 'itinerary'))
        setSaveState('saved')
      } else {
        setSaveState('local')
      }
      if (!options.silent) {
        setFieldErrors({})
        setFormError(null)
        setSavedNotice('Itinerary saved.')
      }
      return true
    } catch (saveFailure) {
      if (
        saveFailure instanceof ApiError &&
        saveFailure.code === 'PRODUCT_ITINERARY_START_END_TYPE_INVALID' &&
        !options.silent
      ) {
        setFieldErrors({ startEndType: saveFailure.message })
      }
      if (!options.silent) setFormError(errorMessage(saveFailure))
      setSaveState('error')
      setSaveErrorDetail(errorMessage(saveFailure))
      return false
    } finally {
      if (!options.silent) setSaving(false)
    }
  }

  const queueSave = (options: { silent: boolean }): Promise<boolean> => {
    const next = saveQueueRef.current.then(
      () => performSave(options),
      () => performSave(options),
    )
    saveQueueRef.current = next
    return next
  }

  useEffect(() => {
    if (!draftLoadedRef.current || !id || !dirty) return
    writeProductDraft(productDraftKey(id, 'itinerary'), form)
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current)
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null
      void queueSave({ silent: true })
    }, 1000)
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current)
        saveTimerRef.current = null
      }
    }
  }, [form, dirty, id])

  const leaveTo = async (path: string) => {
    if (id) {
      if (dirty) {
        writeProductDraft(productDraftKey(id, 'itinerary'), formRef.current)
      }
      const errors = validateForm(formRef.current)
      if (Object.keys(errors).length === 0) {
        await queueSave({ silent: true })
      }
    }
    navigate(path)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await queueSave({ silent: false })
  }

  const handleGoToStepFour = async () => {
    if (!id) return
    const saved = await queueSave({ silent: false })
    if (saved) {
      navigate(`/products/${id}/inclusion-exclusion-faq`)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-5 w-72" />
        </div>
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    )
  }

  if (loadError || !id) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link to="/products">
            <ArrowLeft />
            Back to Products
          </Link>
        </Button>
        <Alert variant="destructive">
          <AlertTitle>Could not load product</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{loadError ?? 'Product not found.'}</span>
            {id ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReloadToken((value) => value + 1)}
              >
                <RefreshCw />
                Try again
              </Button>
            ) : null}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <Button variant="ghost" size="sm" asChild className="-ml-2">
            <Link
              to="/products"
              onClick={(event) => {
                event.preventDefault()
                void leaveTo('/products')
              }}
            >
              <ArrowLeft />
              Back to Products
            </Link>
          </Button>
          <h1 className="text-2xl font-semibold tracking-tight">Itinerary</h1>
          <p className="text-sm text-muted-foreground">
            {product
              ? `Build the shared day-wise itinerary for ${product.title}. Stays, transfers, activities, notes, and meals can differ per tier.`
              : 'Build the shared day-wise itinerary for this product.'}
          </p>
        </div>
        <ProductDraftStatus
          state={saveState}
          errorMessage={saveErrorDetail}
          className="sm:pt-1"
        />
      </div>

      <ProductStepperCard
        currentStep={3}
        productId={id}
        lifecycle={lifecycle}
        onNavigate={(step) => {
          if (!id || step === 3) return
          void leaveTo(
            step === 1
              ? `/products/${id}/edit`
              : step === 2
                ? `/products/${id}/packages`
                : step === 4
                  ? `/products/${id}/inclusion-exclusion-faq`
                  : step === 5
                    ? `/products/${id}/media`
                    : `/products/${id}/publish`,
          )
        }}
      />

      {formError ? (
        <Alert variant="destructive">
          <AlertTitle>Could not save itinerary</AlertTitle>
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}
      {savedNotice ? (
        <Alert>
          <AlertDescription>{savedNotice}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <Card>
          <CardContent className="space-y-5 p-5">
            <div>
              <h2 className="text-base font-semibold">
                How does this trip start and end?
              </h2>
              <p className="text-sm text-muted-foreground">
                Choose one pattern to generate the shared day-wise itinerary.
              </p>
            </div>

            <fieldset className="space-y-2">
              <legend className="sr-only">How does this trip start and end?</legend>
              <div className="grid gap-3 lg:grid-cols-2">
                {PRODUCT_ITINERARY_START_END_OPTIONS.map((option) => {
                  const selected = form.startEndType === option.value
                  return (
                    <label
                      key={option.value}
                      className={cn(
                        'flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 transition-colors',
                        selected
                          ? 'border-primary bg-primary/5'
                          : 'hover:bg-muted',
                      )}
                    >
                      <input
                        type="radio"
                        name="itineraryStartEndType"
                        value={option.value}
                        checked={selected}
                        onChange={() => handleStartEndTypeChange(option.value)}
                        disabled={saving}
                        className="mt-0.5 size-4 accent-primary"
                      />
                      <span className="min-w-0 space-y-1">
                        <span
                          className={cn(
                            'block text-sm',
                            selected ? 'font-medium' : '',
                          )}
                        >
                          {option.label}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {itineraryTimelinePreview(option.value, form.numberOfDays)}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
              {fieldErrors.startEndType ? (
                <p className="text-xs text-destructive">{fieldErrors.startEndType}</p>
              ) : null}
            </fieldset>

            <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-muted/20 p-3">
              <div className="space-y-2">
                <Label htmlFor="itinerary-days-count">Number of days</Label>
                <Input
                  id="itinerary-days-count"
                  type="number"
                  min={1}
                  max={60}
                  value={form.numberOfDays}
                  onChange={(event) => handleDaysCountChange(event.target.value)}
                  className="w-28"
                  disabled={saving}
                  aria-describedby="itinerary-days-help"
                />
              </div>
              <p id="itinerary-days-help" className="max-w-md pb-1 text-xs text-muted-foreground">
                Sets the number of numbered days (Day 1 … Day {form.numberOfDays}). Start
                Day and End Day are added automatically for patterns that include them.
              </p>
            </div>
          </CardContent>
        </Card>

        {form.startEndType ? (
          <div className="space-y-4" aria-label="Itinerary days">
            {fieldErrors.days ? (
              <p className="text-sm text-destructive">{fieldErrors.days}</p>
            ) : null}
            {form.days.map((day) => {
              const storedTier = activeTiers[day.key]
              const activeTier =
                storedTier && selectedTiers.includes(storedTier)
                  ? storedTier
                  : selectedTiers[0]
              const heading = dayHeading(day)
              const overnightLabel =
                day.kind === 'day' ? 'Overnight In' : 'Journey Ends In'
              return (
                <Card key={day.key}>
                  <CardContent className="space-y-4 p-5">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-semibold">{heading}</h3>
                        {day.kind !== 'day' ? (
                          <span className="text-xs text-muted-foreground">
                            {day.kind === 'start'
                              ? 'Overnight journey start'
                              : 'Selected end day'}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        stays, transfers, activities and meals separate for each package
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor={`itinerary-title-${day.key}`}>
                          Day Title <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id={`itinerary-title-${day.key}`}
                          value={day.title}
                          onChange={(event) =>
                            updateDay(day.key, { title: event.target.value })
                          }
                          placeholder={
                            day.kind === 'day' ? 'e.g. Arrival and Ridge Walk' : heading
                          }
                          maxLength={160}
                          disabled={saving}
                          aria-invalid={
                            Boolean(fieldErrors[`title-${day.key}`]) || undefined
                          }
                        />
                        {fieldErrors[`title-${day.key}`] ? (
                          <p className="text-xs text-destructive">
                            {fieldErrors[`title-${day.key}`]}
                          </p>
                        ) : null}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`itinerary-overnight-${day.key}`}>
                          {overnightLabel}
                        </Label>
                        <Select
                          value={day.overnightDestinationId ?? 'none'}
                          onValueChange={(value) => {
                            const nextId = value === 'none' ? null : value
                            const nextName = nextId
                              ? (product?.destinations.find(
                                  (destination) => destination.id === nextId,
                                )?.name ?? null)
                              : null
                            updateDay(day.key, {
                              overnightDestinationId: nextId,
                              overnightDestinationName: nextName,
                            })
                          }}
                          disabled={saving}
                        >
                          <SelectTrigger
                            id={`itinerary-overnight-${day.key}`}
                            className="w-full"
                            aria-invalid={
                              Boolean(fieldErrors[`overnight-${day.key}`]) || undefined
                            }
                          >
                            <SelectValue placeholder="Select destination" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">No overnight destination</SelectItem>
                            {(product?.destinations ?? []).map((destination) => (
                              <SelectItem key={destination.id} value={destination.id}>
                                {destination.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {fieldErrors[`overnight-${day.key}`] ? (
                          <p className="text-xs text-destructive">
                            {fieldErrors[`overnight-${day.key}`]}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`itinerary-description-${day.key}`}>
                        Description
                      </Label>
                      <Textarea
                        id={`itinerary-description-${day.key}`}
                        value={day.description}
                        onChange={(event) =>
                          updateDay(day.key, { description: event.target.value })
                        }
                        placeholder="Describe what happens on this day..."
                        rows={3}
                        maxLength={2000}
                        disabled={saving}
                        aria-invalid={
                          Boolean(fieldErrors[`description-${day.key}`]) || undefined
                        }
                      />
                      {fieldErrors[`description-${day.key}`] ? (
                        <p className="text-xs text-destructive">
                          {fieldErrors[`description-${day.key}`]}
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-3">
                      <p className="text-xs text-muted-foreground">
                        {day.kind === 'start'
                          ? 'Travelling tonight · no stay needed'
                          : day.kind === 'end'
                            ? 'Journey ends today'
                            : `Overnight in ${
                                day.overnightDestinationName ??
                                product?.destinations.find(
                                  (destination) => destination.id === day.overnightDestinationId,
                                )?.name ??
                                '—'
                              }`}
                      </p>

                      {selectedTiers.length === 0 ? (
                        <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                          No package tiers selected yet. Add at least one package tier on
                          the Packages step to plan tier-wise stays, transfers, activities,
                          notes, and meals.
                        </div>
                      ) : activeTier ? (
                        <>
                          <div
                            role="tablist"
                            aria-label={`${heading} tiers`}
                            className="flex flex-wrap items-end gap-5 border-b"
                          >
                            {selectedTiers.map((tier) => {
                              const active = activeTier === tier
                              const complete = day.tiers[tier].items.length > 0
                              return (
                                <button
                                  key={tier}
                                  type="button"
                                  id={`tier-tab-${day.key}-${tier}`}
                                  role="tab"
                                  aria-selected={active}
                                  aria-controls={`tier-panel-${day.key}-${tier}`}
                                  title={`Backend tier: ${PRODUCT_PACKAGE_TIER_LABELS[tier]}`}
                                  onClick={() =>
                                    setActiveTiers((current) => ({
                                      ...current,
                                      [day.key]: tier,
                                    }))
                                  }
                                  disabled={saving}
                                  className={cn(
                                    'relative flex items-center gap-2 pb-2 text-sm transition-colors disabled:opacity-60',
                                    active
                                      ? 'font-medium text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary'
                                      : 'text-muted-foreground hover:text-foreground',
                                  )}
                                >
                                  {tierLabel(tier)}
                                  <span
                                    className={cn(
                                      'text-xs font-normal',
                                      complete
                                        ? 'text-teal-600 dark:text-teal-400'
                                        : 'text-muted-foreground',
                                    )}
                                  >
                                    {complete ? 'Complete' : 'Incomplete'}
                                  </span>
                                </button>
                              )
                            })}
                          </div>

                          <div
                            id={`tier-panel-${day.key}-${activeTier}`}
                            role="tabpanel"
                            aria-labelledby={`tier-tab-${day.key}-${activeTier}`}
                            className="space-y-3"
                          >
                            <ItineraryTierContentEditor
                              tier={activeTier}
                              tiers={selectedTiers}
                              content={day.tiers[activeTier]}
                              onChange={(content) => updateDayTier(day.key, activeTier, content)}
                              tierLabels={tierLabels}
                              onCopyDayFrom={(sourceTier) =>
                                copyDayFrom(day.key, activeTier, sourceTier)
                              }
                              onCopyAllDaysFrom={(sourceTier) =>
                                copyAllDaysFrom(activeTier, sourceTier)
                              }
                              disabled={saving}
                            />
                          </div>
                        </>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="p-5 text-sm text-muted-foreground">
              Choose how this trip starts and ends above to start building the day-wise
              itinerary.
            </CardContent>
          </Card>
        )}

        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-background/95 p-3 shadow-sm backdrop-blur">
          <Button type="button" variant="outline" asChild>
            <Link
              to={`/products/${id}/packages`}
              onClick={(event) => {
                event.preventDefault()
                void leaveTo(`/products/${id}/packages`)
              }}
            >
              Back to Packages
            </Link>
          </Button>
          <Button type="submit" variant="outline" disabled={saving}>
            {saving ? 'Saving...' : 'Save itinerary'}
          </Button>
          <Button type="button" onClick={handleGoToStepFour} disabled={saving}>
            {saving ? 'Saving...' : 'Next: Inclusion / Exclusion / FAQ'}
          </Button>
        </div>
      </form>
    </div>
  )
}
