import {
  ArrowLeft,
  Check,
  Plus,
  RefreshCw,
  Send,
  Settings2,
  Star,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { ApiError, errorMessage } from '@/api/client'
import {
  createProduct,
  getProduct,
  listProductAudiences,
  listProductThemes,
  publishProduct,
  updateProduct,
} from '@/api/products'
import { listSupplyOptions } from '@/api/supply-options'
import { useAuth } from '@/auth/auth-context'
import {
  DestinationMultiPicker,
  type DestinationSelection,
} from '@/components/product/destination-multi-picker'
import { EventActivityPicker } from '@/components/product/event-activity-picker'
import { ProductOptionsDialog } from '@/components/product/product-options-dialog'
import {
  ProductDraftStatus,
  type DraftSaveState,
} from '@/components/product/product-draft-status'
import { ProductStepperCard } from '@/components/product/product-stepper-card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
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
import type { SupplyOptionRef } from '@/pages/supply/supply-option-data'
import {
  DEFAULT_VIBE_TITLE,
  DEPARTURE_MODE_LABELS,
  LIFECYCLE_LABELS,
  OPERATED_BY_OPTIONS,
  PRODUCT_TYPE_DEPARTURE_MODE,
  PRODUCT_TYPE_OPTIONS,
  PRODUCT_URL_PREFIX,
  VISIBILITY_OPTIONS,
  isHttpUrl,
  productUrlLabel,
  slugifyTitle,
  type Product,
  type ProductLifecycle,
  type ProductOperatedBy,
  type ProductOption,
  type ProductPayload,
  type ProductType,
  type ProductVisibility,
} from './product-data'

interface RatingRow {
  categoryId: string
  stars: number
}

interface FormState {
  title: string
  slug: string
  operatedBy: '' | ProductOperatedBy
  dmcName: string
  productLink: string
  visibility: '' | ProductVisibility
  productCode: string
  productType: '' | ProductType
  destinations: DestinationSelection[]
  primaryDestinationId: string | null
  startPoint: string
  endPoint: string
  minAge: string
  maxAge: string
  minGroupSize: string
  maxGroupSize: string
  womenOnly: boolean
  eventActivityId: string
  eventActivityName: string
  audienceIds: string[]
  themeIds: string[]
  metaTitle: string
  metaDescription: string
  vibeTitle: string
  activityRatings: RatingRow[]
}

function createEmptyForm(): FormState {
  return {
    title: '',
    slug: '',
    operatedBy: '',
    dmcName: '',
    productLink: '',
    visibility: '',
    productCode: '',
    productType: '',
    destinations: [],
    primaryDestinationId: null,
    startPoint: '',
    endPoint: '',
    minAge: '',
    maxAge: '',
    minGroupSize: '',
    maxGroupSize: '',
    womenOnly: false,
    eventActivityId: '',
    eventActivityName: '',
    audienceIds: [],
    themeIds: [],
    metaTitle: '',
    metaDescription: '',
    vibeTitle: DEFAULT_VIBE_TITLE,
    activityRatings: [],
  }
}

function formFromProduct(product: Product): FormState {
  return {
    title: product.title,
    slug: product.slug,
    operatedBy: product.operatedBy,
    dmcName: product.dmcName,
    productLink: product.productLink,
    visibility: product.visibility,
    productCode: product.productCode,
    productType: product.productType,
    destinations: product.destinations.map(({ id, name }) => ({ id, name })),
    primaryDestinationId: product.primaryDestinationId,
    startPoint: product.startPoint,
    endPoint: product.endPoint,
    minAge: String(product.minAge),
    maxAge: String(product.maxAge),
    minGroupSize: String(product.minGroupSize),
    maxGroupSize: String(product.maxGroupSize),
    womenOnly: product.womenOnly,
    eventActivityId: product.eventActivityId ?? '',
    eventActivityName: product.eventActivityName ?? '',
    audienceIds: [...product.audienceIds],
    themeIds: [...product.themeIds],
    metaTitle: product.metaTitle,
    metaDescription: product.metaDescription,
    vibeTitle: product.vibeTitle,
    activityRatings: product.activityRatings.map((rating) => ({
      categoryId: rating.categoryId,
      stars: rating.stars,
    })),
  }
}

function normalizeDetailsDraft(value: unknown): FormState | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const source = value as Record<string, unknown>
  if (
    typeof source.title !== 'string' ||
    typeof source.slug !== 'string' ||
    !Array.isArray(source.destinations) ||
    !Array.isArray(source.audienceIds) ||
    !Array.isArray(source.themeIds) ||
    !Array.isArray(source.activityRatings)
  ) {
    return null
  }
  const base = createEmptyForm()
  const operatedBy = source.operatedBy
  const visibility = source.visibility
  const productType = source.productType
  return {
    ...base,
    title: source.title,
    slug: source.slug,
    operatedBy:
      operatedBy === 'in_house' || operatedBy === 'partner' || operatedBy === 'dmc'
        ? operatedBy
        : '',
    dmcName: typeof source.dmcName === 'string' ? source.dmcName : '',
    productLink: typeof source.productLink === 'string' ? source.productLink : '',
    visibility:
      visibility === 'public' || visibility === 'internal' ? visibility : '',
    productCode: typeof source.productCode === 'string' ? source.productCode : '',
    productType:
      productType === 'community' || productType === 'customised' ? productType : '',
    destinations: source.destinations as DestinationSelection[],
    primaryDestinationId:
      typeof source.primaryDestinationId === 'string' ? source.primaryDestinationId : null,
    startPoint: typeof source.startPoint === 'string' ? source.startPoint : '',
    endPoint: typeof source.endPoint === 'string' ? source.endPoint : '',
    minAge: typeof source.minAge === 'string' ? source.minAge : '',
    maxAge: typeof source.maxAge === 'string' ? source.maxAge : '',
    minGroupSize: typeof source.minGroupSize === 'string' ? source.minGroupSize : '',
    maxGroupSize: typeof source.maxGroupSize === 'string' ? source.maxGroupSize : '',
    womenOnly: Boolean(source.womenOnly),
    eventActivityId: typeof source.eventActivityId === 'string' ? source.eventActivityId : '',
    eventActivityName:
      typeof source.eventActivityName === 'string' ? source.eventActivityName : '',
    audienceIds: source.audienceIds as string[],
    themeIds: source.themeIds as string[],
    metaTitle: typeof source.metaTitle === 'string' ? source.metaTitle : '',
    metaDescription: typeof source.metaDescription === 'string' ? source.metaDescription : '',
    vibeTitle: typeof source.vibeTitle === 'string' ? source.vibeTitle : DEFAULT_VIBE_TITLE,
    activityRatings: source.activityRatings as RatingRow[],
  }
}

function parseWholeNumber(value: string): number | null {
  const trimmed = value.trim()
  if (!/^\d+$/.test(trimmed)) return null
  return Number(trimmed)
}

function validateForm(form: FormState): Record<string, string> {
  const errors: Record<string, string> = {}
  const title = form.title.trim()
  if (title.length < 2 || title.length > 160) {
    errors.title = 'Title must be between 2 and 160 characters.'
  }
  const slug = form.slug.trim()
  if (
    slug.length < 2 ||
    slug.length > 120 ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
  ) {
    errors.slug = 'Slug must be 2–120 lowercase letters, numbers, and single hyphens.'
  }
  if (!form.operatedBy) {
    errors.operatedBy = 'Choose how this product is operated.'
  }
  if (!form.visibility) {
    errors.visibility = 'Choose a visibility.'
  }
  if (form.operatedBy === 'dmc') {
    if (!form.dmcName.trim() || form.dmcName.trim().length > 120) {
      errors.dmcName = 'DMC name is required (max 120 characters).'
    }
    const link = form.productLink.trim()
    if (!link || link.length > 500 || !isHttpUrl(link)) {
      errors.productLink = 'Enter a valid http(s) product link.'
    }
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,59}$/.test(form.productCode.trim())) {
    errors.productCode =
      'Product code must be 1–60 letters, numbers, hyphens, or underscores.'
  }
  if (!form.productType) {
    errors.productType = 'Choose a product type.'
  }
  if (form.destinations.length === 0) {
    errors.destinations = 'Select at least one destination.'
  } else if (
    !form.primaryDestinationId ||
    !form.destinations.some((item) => item.id === form.primaryDestinationId)
  ) {
    errors.destinations = 'Choose one selected destination as the primary destination.'
  }
  if (form.startPoint.trim().length > 160) {
    errors.startPoint = 'Start point must be 160 characters or fewer.'
  }
  if (form.endPoint.trim().length > 160) {
    errors.endPoint = 'End point must be 160 characters or fewer.'
  }
  const minAge = parseWholeNumber(form.minAge)
  const maxAge = parseWholeNumber(form.maxAge)
  if (
    minAge === null ||
    maxAge === null ||
    minAge < 0 ||
    maxAge > 120 ||
    minAge > maxAge
  ) {
    errors.age = 'Enter a whole-year age range from 0 to 120 (minimum cannot exceed maximum).'
  }
  const minGroup = parseWholeNumber(form.minGroupSize)
  const maxGroup = parseWholeNumber(form.maxGroupSize)
  if (
    minGroup === null ||
    maxGroup === null ||
    minGroup < 1 ||
    maxGroup > 1000 ||
    minGroup > maxGroup
  ) {
    errors.groupSize =
      'Enter a group size range from 1 to 1000 persons (minimum cannot exceed maximum).'
  }
  if (form.metaTitle.trim().length > 160) {
    errors.metaTitle = 'Meta title must be 160 characters or fewer.'
  }
  if (form.metaDescription.trim().length > 320) {
    errors.metaDescription = 'Meta description must be 320 characters or fewer.'
  }
  if (form.vibeTitle.trim().length < 1 || form.vibeTitle.trim().length > 160) {
    errors.vibeTitle = 'Title is required (max 160 characters).'
  }
  if (form.activityRatings.some((rating) => !rating.categoryId)) {
    errors.activityRatings = 'Choose a category for every activity rating.'
  } else if (
    new Set(form.activityRatings.map((rating) => rating.categoryId)).size !==
    form.activityRatings.length
  ) {
    errors.activityRatings = 'Each activity category can only be rated once.'
  } else if (
    form.activityRatings.some(
      (rating) => !Number.isInteger(rating.stars) || rating.stars < 1 || rating.stars > 5,
    )
  ) {
    errors.activityRatings = 'Ratings must be between 1 and 5 stars.'
  }
  return errors
}

function buildPayload(form: FormState): ProductPayload {
  const isDmc = form.operatedBy === 'dmc'
  return {
    title: form.title.trim(),
    slug: form.slug.trim(),
    operatedBy: form.operatedBy as ProductOperatedBy,
    dmcName: isDmc ? form.dmcName.trim() : '',
    productLink: isDmc ? form.productLink.trim() : '',
    visibility: form.visibility as ProductVisibility,
    productCode: form.productCode.trim(),
    productType: form.productType as ProductType,
    destinationIds: form.destinations.map((item) => item.id),
    primaryDestinationId: form.primaryDestinationId ?? '',
    startPoint: form.startPoint.trim(),
    endPoint: form.endPoint.trim(),
    minAge: parseWholeNumber(form.minAge) ?? 0,
    maxAge: parseWholeNumber(form.maxAge) ?? 0,
    minGroupSize: parseWholeNumber(form.minGroupSize) ?? 1,
    maxGroupSize: parseWholeNumber(form.maxGroupSize) ?? 1,
    womenOnly: form.womenOnly,
    eventActivityId: form.eventActivityId || null,
    audienceIds: form.audienceIds,
    themeIds: form.themeIds,
    metaTitle: form.metaTitle.trim(),
    metaDescription: form.metaDescription.trim(),
    vibeTitle: form.vibeTitle.trim(),
    activityRatings: form.activityRatings.map((rating) => ({
      categoryId: rating.categoryId,
      stars: rating.stars,
    })),
  }
}

const SERVER_ERROR_FIELDS: Record<string, string> = {
  PRODUCT_TITLE_INVALID: 'title',
  PRODUCT_SLUG_INVALID: 'slug',
  PRODUCT_SLUG_TAKEN: 'slug',
  PRODUCT_OPERATED_BY_INVALID: 'operatedBy',
  PRODUCT_DMC_NAME_INVALID: 'dmcName',
  PRODUCT_DMC_LINK_INVALID: 'productLink',
  PRODUCT_VISIBILITY_INVALID: 'visibility',
  PRODUCT_CODE_INVALID: 'productCode',
  PRODUCT_CODE_TAKEN: 'productCode',
  PRODUCT_TYPE_INVALID: 'productType',
  PRODUCT_DESTINATION_INVALID: 'destinations',
  PRODUCT_DESTINATIONS_REQUIRED: 'destinations',
  PRODUCT_PRIMARY_DESTINATION_REQUIRED: 'destinations',
  PRODUCT_PRIMARY_DESTINATION_INVALID: 'destinations',
  PRODUCT_START_POINT_INVALID: 'startPoint',
  PRODUCT_END_POINT_INVALID: 'endPoint',
  PRODUCT_AGE_RANGE_INVALID: 'age',
  PRODUCT_GROUP_SIZE_INVALID: 'groupSize',
  PRODUCT_WOMEN_ONLY_INVALID: 'womenOnly',
  PRODUCT_EVENT_ACTIVITY_INVALID: 'eventActivityId',
  PRODUCT_AUDIENCE_INVALID: 'audiences',
  PRODUCT_THEME_INVALID: 'themes',
  PRODUCT_META_TITLE_INVALID: 'metaTitle',
  PRODUCT_META_DESCRIPTION_INVALID: 'metaDescription',
  PRODUCT_VIBE_TITLE_INVALID: 'vibeTitle',
  PRODUCT_ACTIVITY_RATING_INVALID: 'activityRatings',
  PRODUCT_ACTIVITY_CATEGORY_INVALID: 'activityRatings',
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="text-xs text-destructive">
      {message}
    </p>
  )
}

export function ProductStepperPage() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()
  const { can } = useAuth()
  const isEdit = Boolean(id)

  const [form, setForm] = useState<FormState>(() => createEmptyForm())
  const [product, setProduct] = useState<Product | null>(null)
  const [lifecycle, setLifecycle] = useState<ProductLifecycle>('draft')
  const [loadError, setLoadError] = useState<string | null>(null)
  const [productLoading, setProductLoading] = useState(Boolean(id))
  const [slugTouched, setSlugTouched] = useState(Boolean(id))

  const [audiences, setAudiences] = useState<ProductOption[]>([])
  const [themes, setThemes] = useState<ProductOption[]>([])
  const [activityCategories, setActivityCategories] = useState<SupplyOptionRef[]>([])
  const [referenceLoading, setReferenceLoading] = useState(true)
  const [referenceError, setReferenceError] = useState<string | null>(null)
  const [referenceRevision, setReferenceRevision] = useState(0)
  const [refreshingCategories, setRefreshingCategories] = useState(false)

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [optionsOpen, setOptionsOpen] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [saveState, setSaveState] = useState<DraftSaveState>('idle')
  const [saveErrorDetail, setSaveErrorDetail] = useState<string | null>(null)

  const formRef = useRef(form)
  const lastSavedSignatureRef = useRef('')
  const draftLoadedRef = useRef(false)
  const saveTimerRef = useRef<number | null>(null)
  const saveQueueRef = useRef<Promise<Product | null>>(Promise.resolve(null))
  const pendingNoticeRef = useRef<string | null>(null)

  useEffect(() => {
    formRef.current = form
  }, [form])

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    setReferenceLoading(true)
    setReferenceError(null)
    Promise.all([
      listProductAudiences(controller.signal),
      listProductThemes(controller.signal),
      listSupplyOptions(controller.signal),
    ])
      .then(([audienceResult, themeResult, supplyResult]) => {
        if (cancelled) return
        setAudiences(audienceResult.data)
        setThemes(themeResult.data)
        setActivityCategories(supplyResult.data.activityCategories)
      })
      .catch((loadFailure: unknown) => {
        if (cancelled) return
        if (loadFailure instanceof DOMException && loadFailure.name === 'AbortError') return
        setReferenceError(errorMessage(loadFailure))
      })
      .finally(() => {
        if (!cancelled) setReferenceLoading(false)
      })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [referenceRevision])

  useEffect(() => {
    draftLoadedRef.current = false
    if (!id) {
      const baseForm = createEmptyForm()
      const draft = readProductDraft<FormState>(productDraftKey('new', 'details'))
      const restored = normalizeDetailsDraft(draft)
      setProduct(null)
      setLifecycle('draft')
      setForm(restored ?? baseForm)
      lastSavedSignatureRef.current = JSON.stringify(baseForm)
      setSlugTouched(Boolean(restored))
      setProductLoading(false)
      setLoadError(null)
      setFieldErrors({})
      setFormError(null)
      setActionError(null)
      setSaveErrorDetail(null)
      if (restored) {
        setDirty(true)
        setSaveState('local')
        setSavedNotice('Restored unsaved product changes.')
      } else {
        setDirty(false)
        setSaveState('idle')
        setSavedNotice(null)
      }
      draftLoadedRef.current = true
      return
    }
    const controller = new AbortController()
    let cancelled = false
    setProductLoading(true)
    setLoadError(null)
    getProduct(id, controller.signal)
      .then((loaded) => {
        if (cancelled) return
        setProduct(loaded)
        setLifecycle(loaded.lifecycle)
        const baseForm = formFromProduct(loaded)
        const draft = readProductDraft<FormState>(productDraftKey(id, 'details'))
        const restored = normalizeDetailsDraft(draft)
        lastSavedSignatureRef.current = JSON.stringify(baseForm)
        if (restored) {
          setForm(restored)
          setSlugTouched(true)
          setDirty(true)
          setSaveState('local')
          setSavedNotice('Restored unsaved product changes.')
        } else {
          setForm(baseForm)
          setSlugTouched(true)
          setDirty(false)
          setSaveState('idle')
          setSavedNotice(pendingNoticeRef.current)
          pendingNoticeRef.current = null
        }
        setFieldErrors({})
        setFormError(null)
        setSaveErrorDetail(null)
        draftLoadedRef.current = true
      })
      .catch((loadFailure: unknown) => {
        if (cancelled) return
        if (loadFailure instanceof DOMException && loadFailure.name === 'AbortError') return
        setLoadError(errorMessage(loadFailure))
      })
      .finally(() => {
        if (!cancelled) setProductLoading(false)
      })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [id])

  useEffect(() => {
    if (!draftLoadedRef.current) return
    const signature = JSON.stringify(form)
    if (signature === lastSavedSignatureRef.current) {
      if (dirty) {
        setDirty(false)
        clearProductDraft(productDraftKey(id ?? 'new', 'details'))
        setSaveState(id ? 'saved' : 'idle')
      }
      return
    }
    setDirty(true)
    setSavedNotice(null)
    setFormError(null)
    setActionError(null)
    setSaveState((current) => (current === 'saving' ? current : 'local'))
  }, [form, id, dirty])

  const patchForm = (patch: Partial<FormState>) => {
    setForm((current) => ({ ...current, ...patch }))
    setSavedNotice(null)
    setFormError(null)
    setActionError(null)
  }

  const handleTitleChange = (value: string) => {
    if (slugTouched) {
      patchForm({ title: value })
    } else {
      patchForm({ title: value, slug: slugifyTitle(value) })
    }
  }

  const toggleOptionId = (field: 'audienceIds' | 'themeIds', optionId: string) => {
    setForm((current) => {
      const exists = current[field].includes(optionId)
      const next = exists
        ? current[field].filter((item) => item !== optionId)
        : [...current[field], optionId]
      return { ...current, [field]: next }
    })
    setSavedNotice(null)
    setFormError(null)
  }

  const updateRating = (index: number, patch: Partial<RatingRow>) => {
    setForm((current) => ({
      ...current,
      activityRatings: current.activityRatings.map((rating, ratingIndex) =>
        ratingIndex === index ? { ...rating, ...patch } : rating,
      ),
    }))
    setSavedNotice(null)
    setFormError(null)
  }

  const addRating = () => {
    setForm((current) => ({
      ...current,
      activityRatings: [...current.activityRatings, { categoryId: '', stars: 5 }],
    }))
    setSavedNotice(null)
    setFormError(null)
  }

  const removeRating = (index: number) => {
    setForm((current) => ({
      ...current,
      activityRatings: current.activityRatings.filter((_, ratingIndex) => ratingIndex !== index),
    }))
    setSavedNotice(null)
    setFormError(null)
  }

  const refreshCategories = async () => {
    setRefreshingCategories(true)
    try {
      const result = await listSupplyOptions()
      setActivityCategories(result.data.activityCategories)
    } catch (refreshFailure) {
      setFormError(errorMessage(refreshFailure))
    } finally {
      setRefreshingCategories(false)
    }
  }

  const handleOptionsUpdated = (nextAudiences: ProductOption[], nextThemes: ProductOption[]) => {
    setAudiences(nextAudiences)
    setThemes(nextThemes)
  }

  const performSave = async (options: { silent: boolean }): Promise<Product | null> => {
    const snapshot = formRef.current
    const errors = validateForm(snapshot)
    if (Object.keys(errors).length > 0) {
      if (!options.silent) {
        setFieldErrors(errors)
        setFormError('Please fix the highlighted fields before saving.')
      }
      setSaveState('local')
      return null
    }
    if (!id && options.silent) return null
    if (!options.silent) {
      setActionError(null)
      setSavedNotice(null)
      setFormError(null)
      setSaving(true)
    }
    setSaveState('saving')
    setSaveErrorDetail(null)
    try {
      const payload = buildPayload(snapshot)
      const saved = id ? await updateProduct(id, payload) : await createProduct(payload)
      setProduct(saved)
      setLifecycle(saved.lifecycle)
      setSlugTouched(true)
      const snapshotSignature = JSON.stringify(snapshot)
      lastSavedSignatureRef.current = snapshotSignature
      if (JSON.stringify(formRef.current) === snapshotSignature) {
        setDirty(false)
        setSaveState('saved')
        clearProductDraft(productDraftKey(id ?? 'new', 'details'))
      } else {
        setDirty(true)
        setSaveState('local')
      }
      if (!id) {
        clearProductDraft(productDraftKey('new', 'details'))
        pendingNoticeRef.current = 'Product saved as draft.'
        setSavedNotice('Product saved as draft.')
        navigate(`/products/${saved.id}/edit`, { replace: true })
      } else if (!options.silent) {
        setSavedNotice('Product changes saved.')
      }
      if (!options.silent) setFieldErrors({})
      return saved
    } catch (saveFailure) {
      if (saveFailure instanceof ApiError) {
        const field = SERVER_ERROR_FIELDS[saveFailure.code]
        if (field && !options.silent) {
          setFieldErrors({ [field]: saveFailure.message })
        }
      }
      if (!options.silent) setFormError(errorMessage(saveFailure))
      setSaveState('error')
      setSaveErrorDetail(errorMessage(saveFailure))
      return null
    } finally {
      if (!options.silent) setSaving(false)
    }
  }

  const queueSave = (options: { silent: boolean }): Promise<Product | null> => {
    const next = saveQueueRef.current.then(
      () => performSave(options),
      () => performSave(options),
    )
    saveQueueRef.current = next
    return next
  }

  useEffect(() => {
    if (!draftLoadedRef.current || !dirty) return
    writeProductDraft(productDraftKey(id ?? 'new', 'details'), form)
    if (!id) return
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
    if (dirty) writeProductDraft(productDraftKey(id ?? 'new', 'details'), formRef.current)
    if (id) {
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

  const handleGoToStep = async (step: 2 | 3 | 4 | 5) => {
    pendingNoticeRef.current = null
    const saved = await queueSave({ silent: false })
    if (saved) {
      const pathSegment =
        step === 2
          ? 'packages'
          : step === 3
            ? 'itinerary'
            : step === 4
              ? 'inclusion-exclusion-faq'
              : 'media'
      navigate(`/products/${saved.id}/${pathSegment}`)
    }
  }

  const handleGoToPackages = async () => {
    await handleGoToStep(2)
  }

  const handlePublish = async () => {
    if (!product || !id) return
    setActionError(null)
    setSavedNotice(null)
    const saved = await queueSave({ silent: false })
    if (!saved) return
    setPublishing(true)
    try {
      const updated = await publishProduct(saved.id)
      setProduct(updated)
      setLifecycle(updated.lifecycle)
      setSavedNotice('Product published.')
    } catch (publishFailure) {
      setActionError(errorMessage(publishFailure))
    } finally {
      setPublishing(false)
    }
  }

  const departureMode = form.productType
    ? PRODUCT_TYPE_DEPARTURE_MODE[form.productType]
    : null

  if (productLoading) {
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

  if (loadError) {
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
          <AlertDescription>{loadError}</AlertDescription>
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
          <h1 className="text-2xl font-semibold tracking-tight">
            {isEdit ? 'Edit Product' : 'Add a Product'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isEdit
              ? 'Update the product details and save your changes.'
              : 'Start with Product Details. New products stay in Draft until published.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ProductDraftStatus state={saveState} errorMessage={saveErrorDetail} />
          {product && lifecycle === 'draft' ? (
            <Button
              type="button"
              variant="outline"
              onClick={handlePublish}
              disabled={publishing || saving}
            >
              <Send />
              {publishing ? 'Publishing...' : 'Publish product'}
            </Button>
          ) : null}
        </div>
      </div>

      <ProductStepperCard
        currentStep={1}
        productId={id ?? product?.id}
        lifecycle={lifecycle}
        onNavigate={(step) => {
          if (step === 1) return
          if (!id) {
            void handleGoToStep(step)
            return
          }
          void leaveTo(
            step === 2
              ? `/products/${id}/packages`
              : step === 3
                ? `/products/${id}/itinerary`
                : step === 4
                  ? `/products/${id}/inclusion-exclusion-faq`
                  : `/products/${id}/media`,
          )
        }}
      />

      {referenceError ? (
        <Alert variant="destructive">
          <AlertTitle>Could not load form data</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{referenceError}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReferenceRevision((value) => value + 1)}
            >
              <RefreshCw />
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}
      {formError ? (
        <Alert variant="destructive">
          <AlertTitle>Could not save product</AlertTitle>
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}
      {actionError ? (
        <Alert variant="destructive">
          <AlertTitle>Could not publish product</AlertTitle>
          <AlertDescription>{actionError}</AlertDescription>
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
              <h2 className="text-base font-semibold">Product Details</h2>
              <p className="text-sm text-muted-foreground">
                Core identity, positioning, destinations, and traveller fit.
              </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="product-title">
                  Title <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="product-title"
                  value={form.title}
                  onChange={(event) => handleTitleChange(event.target.value)}
                  placeholder="e.g. Kasauli Weekend Escape"
                  maxLength={160}
                  disabled={saving}
                  aria-invalid={fieldErrors.title ? true : undefined}
                  aria-describedby={fieldErrors.title ? 'product-title-error' : undefined}
                />
                <FieldError id="product-title-error" message={fieldErrors.title} />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="product-slug">
                    Slug <span className="text-destructive">*</span>
                  </Label>
                  {slugTouched && form.title.trim() ? (
                    <button
                      type="button"
                      className="text-xs font-medium text-primary hover:underline"
                      onClick={() => {
                        setSlugTouched(false)
                        patchForm({ slug: slugifyTitle(form.title) })
                      }}
                    >
                      Generate from title
                    </button>
                  ) : null}
                </div>
                <div
                  className={cn(
                    'flex h-9 items-center overflow-hidden rounded-lg border border-input bg-background focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50',
                    fieldErrors.slug && 'border-destructive focus-within:border-destructive focus-within:ring-destructive/20',
                  )}
                >
                  <span className="flex h-full shrink-0 items-center border-r bg-muted px-3 text-xs text-muted-foreground">
                    {PRODUCT_URL_PREFIX}
                  </span>
                  <input
                    id="product-slug"
                    value={form.slug}
                    onChange={(event) => {
                      setSlugTouched(true)
                      patchForm({
                        slug: event.target.value.toLowerCase().replace(/\s+/g, '-'),
                      })
                    }}
                    placeholder="your-product-slug"
                    disabled={saving}
                    aria-invalid={fieldErrors.slug ? true : undefined}
                    aria-describedby={
                      fieldErrors.slug ? 'product-slug-error' : 'product-slug-help'
                    }
                    className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none disabled:opacity-50"
                  />
                </div>
                {fieldErrors.slug ? (
                  <FieldError id="product-slug-error" message={fieldErrors.slug} />
                ) : (
                  <p id="product-slug-help" className="text-xs text-muted-foreground">
                    Public trip URL: {productUrlLabel(form.slug)}
                  </p>
                )}
              </div>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">
                Operated by <span className="text-destructive">*</span>
              </legend>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Operated by">
                {OPERATED_BY_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    className={cn(
                      'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors',
                      form.operatedBy === option.value
                        ? 'border-primary bg-primary/5 font-medium'
                        : 'hover:bg-muted',
                    )}
                  >
                    <input
                      type="radio"
                      name="operatedBy"
                      value={option.value}
                      checked={form.operatedBy === option.value}
                      onChange={() => patchForm({ operatedBy: option.value })}
                      disabled={saving}
                      className="size-4 accent-primary"
                    />
                    {option.label}
                  </label>
                ))}
              </div>
              <FieldError id="product-operated-by-error" message={fieldErrors.operatedBy} />
              {form.operatedBy === 'dmc' ? (
                <div className="grid gap-4 rounded-lg border bg-muted/30 p-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="product-dmc-name">
                      DMC Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="product-dmc-name"
                      value={form.dmcName}
                      onChange={(event) => patchForm({ dmcName: event.target.value })}
                      placeholder="Partner DMC name"
                      maxLength={120}
                      disabled={saving}
                      aria-invalid={fieldErrors.dmcName ? true : undefined}
                      aria-describedby={fieldErrors.dmcName ? 'product-dmc-name-error' : undefined}
                    />
                    <FieldError id="product-dmc-name-error" message={fieldErrors.dmcName} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="product-link">
                      Product Link <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="product-link"
                      type="url"
                      value={form.productLink}
                      onChange={(event) => patchForm({ productLink: event.target.value })}
                      placeholder="https://dmc.example.com/trip"
                      maxLength={500}
                      disabled={saving}
                      aria-invalid={fieldErrors.productLink ? true : undefined}
                      aria-describedby={fieldErrors.productLink ? 'product-link-error' : undefined}
                    />
                    <FieldError id="product-link-error" message={fieldErrors.productLink} />
                  </div>
                </div>
              ) : null}
            </fieldset>

            <div className="grid gap-5 lg:grid-cols-2">
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">
                  Visibility <span className="text-destructive">*</span>
                </legend>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Visibility">
                  {VISIBILITY_OPTIONS.map((option) => (
                    <label
                      key={option.value}
                      className={cn(
                        'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors',
                        form.visibility === option.value
                          ? 'border-primary bg-primary/5 font-medium'
                          : 'hover:bg-muted',
                      )}
                    >
                      <input
                        type="radio"
                        name="visibility"
                        value={option.value}
                        checked={form.visibility === option.value}
                        onChange={() => patchForm({ visibility: option.value })}
                        disabled={saving}
                        className="size-4 accent-primary"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
                <FieldError id="product-visibility-error" message={fieldErrors.visibility} />
              </fieldset>

              <div className="space-y-2">
                <Label htmlFor="product-lifecycle">Lifecycle</Label>
                <div
                  id="product-lifecycle"
                  className="flex h-9 items-center justify-between rounded-lg border bg-muted/50 px-3"
                  aria-readonly="true"
                >
                  <span className="text-xs text-muted-foreground">Current state</span>
                  <Badge variant={lifecycle === 'published' ? 'default' : 'secondary'}>
                    {LIFECYCLE_LABELS[lifecycle]}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Read-only. Products start as Draft and become Published when you publish them.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-code">
                  Product Code <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="product-code"
                  value={form.productCode}
                  onChange={(event) => patchForm({ productCode: event.target.value })}
                  placeholder="e.g. CM-KASAULI-01"
                  maxLength={60}
                  disabled={saving}
                  aria-invalid={fieldErrors.productCode ? true : undefined}
                  aria-describedby={fieldErrors.productCode ? 'product-code-error' : undefined}
                />
                <FieldError id="product-code-error" message={fieldErrors.productCode} />
              </div>

              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">
                  Product Type <span className="text-destructive">*</span>
                </legend>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Product Type">
                  {PRODUCT_TYPE_OPTIONS.map((option) => (
                    <label
                      key={option.value}
                      className={cn(
                        'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors',
                        form.productType === option.value
                          ? 'border-primary bg-primary/5 font-medium'
                          : 'hover:bg-muted',
                      )}
                    >
                      <input
                        type="radio"
                        name="productType"
                        value={option.value}
                        checked={form.productType === option.value}
                        onChange={() => patchForm({ productType: option.value })}
                        disabled={saving}
                        className="size-4 accent-primary"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
                <FieldError id="product-type-error" message={fieldErrors.productType} />
              </fieldset>

              <div className="space-y-2">
                <Label htmlFor="product-departure-mode">Departure Mode</Label>
                <Input
                  id="product-departure-mode"
                  value={departureMode ? DEPARTURE_MODE_LABELS[departureMode] : ''}
                  placeholder="Select a product type"
                  readOnly
                  aria-readonly="true"
                  className="cursor-default bg-muted/50 text-muted-foreground focus-visible:ring-0"
                />
                <p className="text-xs text-muted-foreground">
                  Derived automatically: Community → Fixed Dates, Customised → On Request.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-destinations">
                Destinations <span className="text-destructive">*</span>
              </Label>
              <DestinationMultiPicker
                id="product-destinations"
                selected={form.destinations}
                primaryId={form.primaryDestinationId}
                onChange={(selected, primaryId) =>
                  patchForm({ destinations: selected, primaryDestinationId: primaryId })
                }
                disabled={saving}
                invalid={Boolean(fieldErrors.destinations)}
                ariaDescribedBy={
                  fieldErrors.destinations ? 'product-destinations-error' : undefined
                }
              />
              {fieldErrors.destinations ? (
                <FieldError id="product-destinations-error" message={fieldErrors.destinations} />
              ) : (
                <p className="text-xs text-muted-foreground">
                  Select one or more destinations from the Destination service. One selected
                  destination must be marked as Primary.
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="product-start-point">Start Point</Label>
                <Input
                  id="product-start-point"
                  value={form.startPoint}
                  onChange={(event) => patchForm({ startPoint: event.target.value })}
                  placeholder="e.g. Delhi"
                  maxLength={160}
                  disabled={saving}
                  aria-invalid={fieldErrors.startPoint ? true : undefined}
                />
                <FieldError id="product-start-point-error" message={fieldErrors.startPoint} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-end-point">End Point</Label>
                <Input
                  id="product-end-point"
                  value={form.endPoint}
                  onChange={(event) => patchForm({ endPoint: event.target.value })}
                  placeholder="e.g. Delhi"
                  maxLength={160}
                  disabled={saving}
                  aria-invalid={fieldErrors.endPoint ? true : undefined}
                />
                <FieldError id="product-end-point-error" message={fieldErrors.endPoint} />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-medium">Who Can Join</h3>
                <p className="text-xs text-muted-foreground">
                  Set the age and group size ranges, and whether this is a women-only product.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium text-muted-foreground">
                    Age (years)
                  </legend>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={120}
                      step={1}
                      value={form.minAge}
                      onChange={(event) => patchForm({ minAge: event.target.value })}
                      placeholder="Min"
                      aria-label="Minimum age in years"
                      disabled={saving}
                      aria-invalid={fieldErrors.age ? true : undefined}
                    />
                    <span className="text-sm text-muted-foreground">to</span>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={120}
                      step={1}
                      value={form.maxAge}
                      onChange={(event) => patchForm({ maxAge: event.target.value })}
                      placeholder="Max"
                      aria-label="Maximum age in years"
                      disabled={saving}
                      aria-invalid={fieldErrors.age ? true : undefined}
                    />
                    <span className="shrink-0 text-xs text-muted-foreground">Years</span>
                  </div>
                  <FieldError id="product-age-error" message={fieldErrors.age} />
                </fieldset>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium text-muted-foreground">
                    Group Size (persons)
                  </legend>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={1000}
                      step={1}
                      value={form.minGroupSize}
                      onChange={(event) => patchForm({ minGroupSize: event.target.value })}
                      placeholder="Min"
                      aria-label="Minimum group size"
                      disabled={saving}
                      aria-invalid={fieldErrors.groupSize ? true : undefined}
                    />
                    <span className="text-sm text-muted-foreground">to</span>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={1000}
                      step={1}
                      value={form.maxGroupSize}
                      onChange={(event) => patchForm({ maxGroupSize: event.target.value })}
                      placeholder="Max"
                      aria-label="Maximum group size"
                      disabled={saving}
                      aria-invalid={fieldErrors.groupSize ? true : undefined}
                    />
                    <span className="shrink-0 text-xs text-muted-foreground">Persons</span>
                  </div>
                  <FieldError id="product-group-size-error" message={fieldErrors.groupSize} />
                </fieldset>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
                <div className="space-y-0.5">
                  <Label htmlFor="product-women-only">Women Only Product</Label>
                  <p className="text-xs text-muted-foreground">
                    Mark this product as exclusively for women travellers.
                  </p>
                </div>
                <button
                  type="button"
                  id="product-women-only"
                  role="switch"
                  aria-checked={form.womenOnly}
                  aria-label="Women Only Product"
                  disabled={saving}
                  onClick={() => patchForm({ womenOnly: !form.womenOnly })}
                  className={cn(
                    'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50',
                    form.womenOnly ? 'bg-primary' : 'bg-muted',
                  )}
                >
                  <span
                    className={cn(
                      'inline-block size-4 rounded-full bg-background shadow-sm transition-transform',
                      form.womenOnly ? 'translate-x-6' : 'translate-x-1',
                    )}
                  />
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-event">Built around an Event</Label>
              <EventActivityPicker
                id="product-event"
                value={form.eventActivityId}
                selectedName={form.eventActivityName}
                onChange={(activity) =>
                  patchForm({
                    eventActivityId: activity?.id ?? '',
                    eventActivityName: activity?.name ?? '',
                  })
                }
                disabled={saving}
                invalid={Boolean(fieldErrors.eventActivityId)}
                ariaDescribedBy={
                  fieldErrors.eventActivityId ? 'product-event-error' : undefined
                }
              />
              <p className="text-xs text-muted-foreground">
                Optional. Search and select one activity from Supply → Activities that this
                product is built around.
              </p>
              <FieldError id="product-event-error" message={fieldErrors.eventActivityId} />
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-medium">Who it's for</h3>
                  <p className="text-xs text-muted-foreground">
                    Select all that apply. Options come from the shared audience collection.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOptionsOpen(true)}
                  disabled={saving}
                >
                  <Settings2 />
                  Manage options
                </Button>
              </div>
              {referenceLoading ? (
                <Skeleton className="h-9 w-72 rounded-full" />
              ) : audiences.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No audience options yet. Use Manage options to add them.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2" role="group" aria-label="Who it's for">
                  {audiences.map((option) => {
                    const selected = form.audienceIds.includes(option.id)
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={selected}
                        disabled={saving}
                        onClick={() => toggleOptionId('audienceIds', option.id)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors disabled:pointer-events-none disabled:opacity-60',
                          selected
                            ? 'border-primary bg-primary/10 font-medium text-primary'
                            : 'hover:bg-muted',
                        )}
                      >
                        {selected ? <Check className="size-3.5" /> : null}
                        {option.name}
                      </button>
                    )
                  })}
                </div>
              )}
              <FieldError id="product-audiences-error" message={fieldErrors.audiences} />
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-medium">Product Theme</h3>
                  <p className="text-xs text-muted-foreground">
                    Select all that apply. Options come from the shared theme collection.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOptionsOpen(true)}
                  disabled={saving}
                >
                  <Settings2 />
                  Manage options
                </Button>
              </div>
              {referenceLoading ? (
                <Skeleton className="h-9 w-72 rounded-full" />
              ) : themes.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No theme options yet. Use Manage options to add them.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2" role="group" aria-label="Product Theme">
                  {themes.map((option) => {
                    const selected = form.themeIds.includes(option.id)
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={selected}
                        disabled={saving}
                        onClick={() => toggleOptionId('themeIds', option.id)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors disabled:pointer-events-none disabled:opacity-60',
                          selected
                            ? 'border-primary bg-primary/10 font-medium text-primary'
                            : 'hover:bg-muted',
                        )}
                      >
                        {selected ? <Check className="size-3.5" /> : null}
                        {option.name}
                      </button>
                    )
                  })}
                </div>
              )}
              <FieldError id="product-themes-error" message={fieldErrors.themes} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-5 p-5">
            <div>
              <h2 className="text-base font-semibold">Search &amp; Sharing</h2>
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-meta-title">Meta Title</Label>
              <Input
                id="product-meta-title"
                value={form.metaTitle}
                onChange={(event) => patchForm({ metaTitle: event.target.value })}
                placeholder="Search and share title"
                maxLength={160}
                disabled={saving}
                aria-invalid={fieldErrors.metaTitle ? true : undefined}
              />
              <div className="flex items-center justify-between gap-2">
                <FieldError id="product-meta-title-error" message={fieldErrors.metaTitle} />
                <span className="ml-auto text-xs text-muted-foreground">
                  {form.metaTitle.length}/160
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-meta-description">Meta Description</Label>
              <Textarea
                id="product-meta-description"
                value={form.metaDescription}
                onChange={(event) => patchForm({ metaDescription: event.target.value })}
                placeholder="Short description for search results and sharing"
                maxLength={320}
                rows={3}
                disabled={saving}
                aria-invalid={fieldErrors.metaDescription ? true : undefined}
              />
              <div className="flex items-center justify-between gap-2">
                <FieldError
                  id="product-meta-description-error"
                  message={fieldErrors.metaDescription}
                />
                <span className="ml-auto text-xs text-muted-foreground">
                  {form.metaDescription.length}/320
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-2">
                <h3 className="text-sm font-medium">Vibe of this Product</h3>
                <Label htmlFor="product-vibe-title">
                  Title <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="product-vibe-title"
                  value={form.vibeTitle}
                  onChange={(event) => patchForm({ vibeTitle: event.target.value })}
                  placeholder={DEFAULT_VIBE_TITLE}
                  maxLength={160}
                  disabled={saving}
                  aria-invalid={fieldErrors.vibeTitle ? true : undefined}
                  aria-describedby={
                    fieldErrors.vibeTitle ? 'product-vibe-title-error' : undefined
                  }
                />
                <FieldError id="product-vibe-title-error" message={fieldErrors.vibeTitle} />
              </div>

              <div className="space-y-2" role="group" aria-label="Activity categories">
                {referenceLoading ? (
                  <Skeleton className="h-20 w-full rounded-lg" />
                ) : activityCategories.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                    No activity categories found. Add them in Supply Options → Activity
                    Categories.
                  </div>
                ) : (
                  <>
                    {form.activityRatings.length > 0 ? (
                      <div className="space-y-2">
                        {form.activityRatings.map((rating, index) => {
                          const availableCategories = activityCategories.filter(
                            (category) =>
                              category.id === rating.categoryId ||
                              !form.activityRatings.some(
                                (other, otherIndex) =>
                                  otherIndex !== index && other.categoryId === category.id,
                              ),
                          )
                          const selectedCategoryName = activityCategories.find(
                            (category) => category.id === rating.categoryId,
                          )?.name
                          return (
                            <div
                              key={index}
                              className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center"
                            >
                              <Select
                                value={rating.categoryId || undefined}
                                onValueChange={(value) =>
                                  updateRating(index, { categoryId: value })
                                }
                                disabled={saving}
                              >
                                <SelectTrigger
                                  className="w-full sm:w-56"
                                  aria-label={`Activity category ${index + 1}`}
                                  aria-invalid={
                                    fieldErrors.activityRatings && !rating.categoryId
                                      ? true
                                      : undefined
                                  }
                                >
                                  <SelectValue placeholder="Select category" />
                                </SelectTrigger>
                                <SelectContent>
                                  {availableCategories.map((category) => (
                                    <SelectItem key={category.id} value={category.id}>
                                      {category.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <div
                                className="flex items-center gap-0.5"
                                role="radiogroup"
                                aria-label={`Star rating${
                                  selectedCategoryName ? ` for ${selectedCategoryName}` : ''
                                }`}
                              >
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    role="radio"
                                    aria-checked={rating.stars === star}
                                    aria-label={`${star} star${star === 1 ? '' : 's'}`}
                                    disabled={saving}
                                    onClick={() => updateRating(index, { stars: star })}
                                    className="rounded p-1 text-muted-foreground transition-colors hover:text-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                                  >
                                    <Star
                                      className={cn(
                                        'size-5',
                                        star <= rating.stars
                                          ? 'fill-amber-400 text-amber-400'
                                          : '',
                                      )}
                                    />
                                  </button>
                                ))}
                              </div>
                              <span className="text-xs text-muted-foreground">
                                {rating.stars}/5
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                className="sm:ml-auto"
                                onClick={() => removeRating(index)}
                                disabled={saving}
                                aria-label="Remove activity category rating"
                              >
                                <Trash2 />
                              </Button>
                            </div>
                          )
                        })}
                      </div>
                    ) : null}
                  </>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addRating}
                    disabled={
                      saving ||
                      activityCategories.length === 0 ||
                      form.activityRatings.length >= activityCategories.length
                    }
                  >
                    <Plus />
                    Add Category
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={refreshCategories}
                    disabled={refreshingCategories || saving}
                  >
                    <RefreshCw className={refreshingCategories ? 'animate-spin' : undefined} />
                    Refresh categories
                  </Button>
                  {can('supply.options') ? (
                    <span className="text-xs text-muted-foreground">
                      Add more in{' '}
                      <Link
                        to="/supply/options?category=activity_category"
                        className="font-medium text-primary hover:underline"
                      >
                        Supply Options → Activity Categories
                      </Link>
                      .
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Ask an admin to add categories in Supply Options → Activity Categories.
                    </span>
                  )}
                </div>
                <FieldError
                  id="product-activity-ratings-error"
                  message={fieldErrors.activityRatings}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-background/95 p-3 shadow-sm backdrop-blur">
          <Button type="button" variant="outline" asChild>
            <Link
              to="/products"
              onClick={(event) => {
                event.preventDefault()
                void leaveTo('/products')
              }}
            >
              Cancel
            </Link>
          </Button>
          <Button type="submit" variant="outline" disabled={saving || publishing}>
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Save product'}
          </Button>
          <Button
            type="button"
            onClick={handleGoToPackages}
            disabled={saving || publishing}
          >
            {saving ? 'Saving...' : 'Next: Packages'}
          </Button>
        </div>
      </form>

      <ProductOptionsDialog
        open={optionsOpen}
        onOpenChange={setOptionsOpen}
        onUpdated={handleOptionsUpdated}
      />
    </div>
  )
}
