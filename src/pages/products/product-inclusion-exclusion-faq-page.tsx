import { ArrowLeft, RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { ApiError, errorMessage } from '@/api/client'
import { getProduct, updateProductInclusionExclusionFaq } from '@/api/products'
import {
  FaqSectionEditor,
  InclusionSectionEditor,
} from '@/components/product/inclusion-exclusion-faq-editors'
import {
  ProductDraftStatus,
  type DraftSaveState,
} from '@/components/product/product-draft-status'
import { ProductStepperCard } from '@/components/product/product-stepper-card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  clearProductDraft,
  productDraftKey,
  readProductDraft,
  writeProductDraft,
} from '@/lib/product-draft'
import { cn } from '@/lib/utils'
import {
  PRODUCT_PACKAGE_TIERS,
  PRODUCT_PACKAGE_TIER_LABELS,
  selectedProductPackageTiers,
  type Product,
  type ProductFaqSection,
  type ProductInclusionContent,
  type ProductInclusionExclusionFaq,
  type ProductInclusionExclusionFaqPayload,
  type ProductInclusionSection,
  type ProductLifecycle,
  type ProductPackageTier,
  type ProductSpecialNote,
} from './product-data'

const MAX_ITEMS = 50
const MAX_ITEM_LENGTH = 300
const MAX_NOTES = 20
const MAX_NOTE_HEADING = 160
const MAX_NOTE_SUMMARY = 1000
const MAX_FAQS = 50
const MAX_QUESTION = 300
const MAX_ANSWER = 2000

function emptyInclusionContent(): ProductInclusionContent {
  return { items: [], specialNotes: [] }
}

function emptyFaqForm(): ProductInclusionExclusionFaq {
  return {
    inclusions: {
      sameForAll: false,
      tiers: {
        budget: emptyInclusionContent(),
        standard: emptyInclusionContent(),
        premium: emptyInclusionContent(),
      },
    },
    exclusions: {
      sameForAll: false,
      tiers: {
        budget: emptyInclusionContent(),
        standard: emptyInclusionContent(),
        premium: emptyInclusionContent(),
      },
    },
    faqs: {
      sameForAll: false,
      tiers: { budget: [], standard: [], premium: [] },
    },
  }
}

function cloneInclusionContent(content: ProductInclusionContent): ProductInclusionContent {
  return {
    items: [...content.items],
    specialNotes: content.specialNotes.map((note) => ({ ...note })),
  }
}

function cloneFaqForm(form: ProductInclusionExclusionFaq): ProductInclusionExclusionFaq {
  return {
    inclusions: {
      sameForAll: form.inclusions.sameForAll,
      tiers: {
        budget: cloneInclusionContent(form.inclusions.tiers.budget),
        standard: cloneInclusionContent(form.inclusions.tiers.standard),
        premium: cloneInclusionContent(form.inclusions.tiers.premium),
      },
    },
    exclusions: {
      sameForAll: form.exclusions.sameForAll,
      tiers: {
        budget: cloneInclusionContent(form.exclusions.tiers.budget),
        standard: cloneInclusionContent(form.exclusions.tiers.standard),
        premium: cloneInclusionContent(form.exclusions.tiers.premium),
      },
    },
    faqs: {
      sameForAll: form.faqs.sameForAll,
      tiers: {
        budget: form.faqs.tiers.budget.map((faq) => ({ ...faq })),
        standard: form.faqs.tiers.standard.map((faq) => ({ ...faq })),
        premium: form.faqs.tiers.premium.map((faq) => ({ ...faq })),
      },
    },
  }
}

function sanitizeItemList(
  raw: unknown,
  maxCount: number,
  maxLength: number,
): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length >= 1 && entry.length <= maxLength)
    .slice(0, maxCount)
}

function sanitizeSpecialNotes(raw: unknown): ProductSpecialNote[] {
  if (!Array.isArray(raw)) return []
  const notes: ProductSpecialNote[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
    const record = entry as Record<string, unknown>
    const heading = typeof record.heading === 'string' ? record.heading.trim() : ''
    const summary = typeof record.summary === 'string' ? record.summary.trim() : ''
    if (
      heading.length < 1 ||
      heading.length > MAX_NOTE_HEADING ||
      summary.length < 1 ||
      summary.length > MAX_NOTE_SUMMARY
    ) {
      continue
    }
    notes.push({ heading, summary })
    if (notes.length >= MAX_NOTES) break
  }
  return notes
}

function sanitizeInclusionContent(raw: unknown): ProductInclusionContent {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return emptyInclusionContent()
  }
  const record = raw as Record<string, unknown>
  return {
    items: sanitizeItemList(record.items, MAX_ITEMS, MAX_ITEM_LENGTH),
    specialNotes: sanitizeSpecialNotes(record.specialNotes),
  }
}

function sanitizeInclusionSection(raw: unknown): ProductInclusionSection {
  const fallback: ProductInclusionSection = {
    sameForAll: false,
    tiers: {
      budget: emptyInclusionContent(),
      standard: emptyInclusionContent(),
      premium: emptyInclusionContent(),
    },
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fallback
  const record = raw as Record<string, unknown>
  const rawTiers =
    record.tiers && typeof record.tiers === 'object' && !Array.isArray(record.tiers)
      ? (record.tiers as Record<string, unknown>)
      : {}
  const sameForAll = record.sameForAll === true
  const tiers: Record<ProductPackageTier, ProductInclusionContent> = {
    budget: sanitizeInclusionContent(rawTiers.budget),
    standard: sanitizeInclusionContent(rawTiers.standard),
    premium: sanitizeInclusionContent(rawTiers.premium),
  }
  if (sameForAll) {
    const shared = cloneInclusionContent(tiers.budget)
    tiers.standard = cloneInclusionContent(shared)
    tiers.premium = cloneInclusionContent(shared)
  }
  return { sameForAll, tiers }
}

function sanitizeFaqList(raw: unknown): Array<{ question: string; answer: string }> {
  if (!Array.isArray(raw)) return []
  const faqs: Array<{ question: string; answer: string }> = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
    const record = entry as Record<string, unknown>
    const question = typeof record.question === 'string' ? record.question.trim() : ''
    const answer = typeof record.answer === 'string' ? record.answer.trim() : ''
    if (
      question.length < 1 ||
      question.length > MAX_QUESTION ||
      answer.length < 1 ||
      answer.length > MAX_ANSWER
    ) {
      continue
    }
    faqs.push({ question, answer })
    if (faqs.length >= MAX_FAQS) break
  }
  return faqs
}

function sanitizeFaqSection(raw: unknown): ProductFaqSection {
  const fallback: ProductFaqSection = {
    sameForAll: false,
    tiers: { budget: [], standard: [], premium: [] },
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fallback
  const record = raw as Record<string, unknown>
  const rawTiers =
    record.tiers && typeof record.tiers === 'object' && !Array.isArray(record.tiers)
      ? (record.tiers as Record<string, unknown>)
      : {}
  const sameForAll = record.sameForAll === true
  const tiers: Record<ProductPackageTier, Array<{ question: string; answer: string }>> = {
    budget: sanitizeFaqList(rawTiers.budget),
    standard: sanitizeFaqList(rawTiers.standard),
    premium: sanitizeFaqList(rawTiers.premium),
  }
  if (sameForAll) {
    const shared = tiers.budget.map((faq) => ({ ...faq }))
    tiers.standard = shared.map((faq) => ({ ...faq }))
    tiers.premium = shared.map((faq) => ({ ...faq }))
  }
  return { sameForAll, tiers }
}

function sanitizeFaqForm(raw: unknown): ProductInclusionExclusionFaq | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  if (
    !record.inclusions ||
    typeof record.inclusions !== 'object' ||
    !record.exclusions ||
    typeof record.exclusions !== 'object' ||
    !record.faqs ||
    typeof record.faqs !== 'object'
  ) {
    return null
  }
  return {
    inclusions: sanitizeInclusionSection(record.inclusions),
    exclusions: sanitizeInclusionSection(record.exclusions),
    faqs: sanitizeFaqSection(record.faqs),
  }
}

function formFromProduct(product: Product): ProductInclusionExclusionFaq {
  return sanitizeFaqForm(product.inclusionExclusionFaq) ?? emptyFaqForm()
}

function validateInclusionSection(
  section: ProductInclusionSection,
  label: string,
): string | null {
  for (const tier of PRODUCT_PACKAGE_TIERS) {
    const content = section.tiers[tier]
    if (content.items.length > MAX_ITEMS) {
      return `${label} for ${PRODUCT_PACKAGE_TIER_LABELS[tier]} can have at most ${MAX_ITEMS} items.`
    }
    for (const item of content.items) {
      const trimmed = item.trim()
      if (trimmed.length < 1 || trimmed.length > MAX_ITEM_LENGTH) {
        return `${label} entries must be between 1 and ${MAX_ITEM_LENGTH} characters.`
      }
    }
    if (content.specialNotes.length > MAX_NOTES) {
      return `${label} can have at most ${MAX_NOTES} special notes.`
    }
    for (const note of content.specialNotes) {
      const heading = note.heading.trim()
      const summary = note.summary.trim()
      if (heading.length < 1 || heading.length > MAX_NOTE_HEADING) {
        return `${label} special note heading is required (max ${MAX_NOTE_HEADING} characters).`
      }
      if (summary.length < 1 || summary.length > MAX_NOTE_SUMMARY) {
        return `${label} special note summary is required (max ${MAX_NOTE_SUMMARY} characters).`
      }
    }
  }
  return null
}

function validateFaqSection(section: ProductFaqSection): string | null {
  for (const tier of PRODUCT_PACKAGE_TIERS) {
    const list = section.tiers[tier]
    if (list.length > MAX_FAQS) {
      return `FAQs for ${PRODUCT_PACKAGE_TIER_LABELS[tier]} can have at most ${MAX_FAQS} entries.`
    }
    for (const faq of list) {
      const question = faq.question.trim()
      const answer = faq.answer.trim()
      if (question.length < 1 || question.length > MAX_QUESTION) {
        return `FAQ question is required (max ${MAX_QUESTION} characters).`
      }
      if (answer.length < 1 || answer.length > MAX_ANSWER) {
        return `FAQ answer is required (max ${MAX_ANSWER} characters).`
      }
    }
  }
  return null
}

function validateFaqForm(form: ProductInclusionExclusionFaq): string | null {
  return (
    validateInclusionSection(form.inclusions, 'Inclusions') ??
    validateInclusionSection(form.exclusions, 'Exclusions') ??
    validateFaqSection(form.faqs)
  )
}

function toPayload(
  form: ProductInclusionExclusionFaq,
): ProductInclusionExclusionFaqPayload {
  const inclusionSection = (section: ProductInclusionSection) => ({
    sameForAll: section.sameForAll,
    tiers: {
      budget: {
        items: section.tiers.budget.items.map((item) => item.trim()),
        specialNotes: section.tiers.budget.specialNotes.map((note) => ({
          heading: note.heading.trim(),
          summary: note.summary.trim(),
        })),
      },
      standard: {
        items: section.tiers.standard.items.map((item) => item.trim()),
        specialNotes: section.tiers.standard.specialNotes.map((note) => ({
          heading: note.heading.trim(),
          summary: note.summary.trim(),
        })),
      },
      premium: {
        items: section.tiers.premium.items.map((item) => item.trim()),
        specialNotes: section.tiers.premium.specialNotes.map((note) => ({
          heading: note.heading.trim(),
          summary: note.summary.trim(),
        })),
      },
    },
  })
  return {
    inclusions: inclusionSection(form.inclusions),
    exclusions: inclusionSection(form.exclusions),
    faqs: {
      sameForAll: form.faqs.sameForAll,
      tiers: {
        budget: form.faqs.tiers.budget.map((faq) => ({
          question: faq.question.trim(),
          answer: faq.answer.trim(),
        })),
        standard: form.faqs.tiers.standard.map((faq) => ({
          question: faq.question.trim(),
          answer: faq.answer.trim(),
        })),
        premium: form.faqs.tiers.premium.map((faq) => ({
          question: faq.question.trim(),
          answer: faq.answer.trim(),
        })),
      },
    },
  }
}

export function ProductInclusionExclusionFaqPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [product, setProduct] = useState<Product | null>(null)
  const [lifecycle, setLifecycle] = useState<ProductLifecycle>('draft')
  const [form, setForm] = useState<ProductInclusionExclusionFaq>(() => emptyFaqForm())
  const [activeTier, setActiveTier] = useState<ProductPackageTier>('budget')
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
        setLifecycle(loaded.lifecycle)
        const baseForm = formFromProduct(loaded)
        const draft = readProductDraft<unknown>(
          productDraftKey(id, 'inclusion-exclusion-faq'),
        )
        const restoredForm = sanitizeFaqForm(draft)
        if (restoredForm) {
          setForm(restoredForm)
          draftLoadedRef.current = true
          setDirty(true)
          setSaveState('local')
          setSavedNotice('Restored unsaved inclusion, exclusion, and FAQ changes.')
        } else {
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

  const tierLabel = (tier: ProductPackageTier): string =>
    product?.packages.find((pkg) => pkg.tier === tier)?.displayName ||
    PRODUCT_PACKAGE_TIER_LABELS[tier]

  const tierLabels: Record<ProductPackageTier, string> = {
    budget: tierLabel('budget'),
    standard: tierLabel('standard'),
    premium: tierLabel('premium'),
  }

  const selectedTiers = selectedProductPackageTiers(product)
  const effectiveTier: ProductPackageTier | undefined = selectedTiers.includes(activeTier)
    ? activeTier
    : selectedTiers[0]

  const markDirty = () => {
    setDirty(true)
    setSavedNotice(null)
    setFormError(null)
    setSaveState((current) => (current === 'saving' ? current : 'local'))
  }

  const updateInclusions = (next: ProductInclusionSection) => {
    setForm((current) => ({ ...cloneFaqForm(current), inclusions: next }))
    markDirty()
  }

  const updateExclusions = (next: ProductInclusionSection) => {
    setForm((current) => ({ ...cloneFaqForm(current), exclusions: next }))
    markDirty()
  }

  const updateFaqs = (next: ProductFaqSection) => {
    setForm((current) => ({ ...cloneFaqForm(current), faqs: next }))
    markDirty()
  }

  const performSave = async (options: { silent: boolean }): Promise<boolean> => {
    if (!id) return false
    const snapshot = formRef.current
    const versionAtStart = editVersionRef.current
    const validationMessage = validateFaqForm(snapshot)
    if (validationMessage) {
      if (!options.silent) {
        setFieldErrors({ form: validationMessage })
        setFormError(validationMessage)
      }
      setSaveState('local')
      return false
    }
    setSaveState('saving')
    setSaveErrorDetail(null)
    if (!options.silent) setSaving(true)
    try {
      const updated = await updateProductInclusionExclusionFaq(
        id,
        toPayload(snapshot),
      )
      setProduct(updated)
      setLifecycle(updated.lifecycle)
      if (editVersionRef.current === versionAtStart) {
        setDirty(false)
        clearProductDraft(productDraftKey(id, 'inclusion-exclusion-faq'))
        setSaveState('saved')
      } else {
        setSaveState('local')
      }
      if (!options.silent) {
        setFieldErrors({})
        setFormError(null)
        setSavedNotice('Inclusion, exclusion, and FAQ details saved.')
      }
      return true
    } catch (saveFailure) {
      if (!options.silent) {
        setFormError(errorMessage(saveFailure))
        if (saveFailure instanceof ApiError) {
          setFieldErrors({ form: saveFailure.message })
        }
      }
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
    writeProductDraft(productDraftKey(id, 'inclusion-exclusion-faq'), form)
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
        writeProductDraft(productDraftKey(id, 'inclusion-exclusion-faq'), formRef.current)
      }
      if (!validateFaqForm(formRef.current)) {
        await queueSave({ silent: true })
      }
    }
    navigate(path)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await queueSave({ silent: false })
  }

  const handleGoToMedia = async () => {
    if (!id) return
    const saved = await queueSave({ silent: false })
    if (saved) {
      navigate(`/products/${id}/media`)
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
          <h1 className="text-2xl font-semibold tracking-tight">
            Inclusion / Exclusion / FAQ
          </h1>
          <p className="text-sm text-muted-foreground">
            {product
              ? `Manage inclusions, exclusions, special notes, and FAQs for ${product.title}.`
              : 'Manage inclusions, exclusions, special notes, and FAQs for this product.'}
          </p>
        </div>
        <ProductDraftStatus
          state={saveState}
          errorMessage={saveErrorDetail}
          className="sm:pt-1"
        />
      </div>

      <ProductStepperCard
        currentStep={4}
        productId={id}
        lifecycle={lifecycle}
        onNavigate={(step) => {
          if (!id || step === 4) return
          void leaveTo(
            step === 1
              ? `/products/${id}/edit`
              : step === 2
                ? `/products/${id}/packages`
                : step === 3
                  ? `/products/${id}/itinerary`
                  : step === 5
                    ? `/products/${id}/media`
                    : `/products/${id}/publish`,
          )
        }}
      />

      {formError ? (
        <Alert variant="destructive">
          <AlertTitle>Could not save inclusion, exclusion, and FAQ details</AlertTitle>
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}
      {savedNotice ? (
        <Alert>
          <AlertDescription>{savedNotice}</AlertDescription>
        </Alert>
      ) : null}
      {fieldErrors.form && !formError ? (
        <p className="text-sm text-destructive">{fieldErrors.form}</p>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Card>
          <CardContent className="space-y-4 p-5">
            <div>
              <h2 className="text-base font-semibold">Package tiers</h2>
              <p className="text-sm text-muted-foreground">
                Choose a package tier to manage its inclusions, exclusions, special
                notes, and FAQs. Inclusions and exclusions can be shared across all
                packages, and the FAQ list can be shared across all tiers.
              </p>
            </div>

            {selectedTiers.length === 0 ? (
              <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                No package tiers selected yet. Add at least one package tier on the
                Packages step to manage inclusions, exclusions, special notes, and FAQs
                for that tier.
              </div>
            ) : (
              <>
                <div
                  role="tablist"
                  aria-label="Inclusion, exclusion, and FAQ package tiers"
                  className="flex flex-wrap items-end gap-5 border-b"
                >
                  {selectedTiers.map((tier) => {
                    const active = effectiveTier === tier
                    return (
                      <button
                        key={tier}
                        type="button"
                        id={`faq-tier-tab-${tier}`}
                        role="tab"
                        aria-selected={active}
                        aria-controls={`faq-tier-panel-${tier}`}
                        title={`Backend tier: ${PRODUCT_PACKAGE_TIER_LABELS[tier]}`}
                        onClick={() => setActiveTier(tier)}
                        disabled={saving}
                        className={cn(
                          'relative pb-2 text-sm transition-colors disabled:opacity-60',
                          active
                            ? 'font-medium text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {tierLabels[tier]}
                      </button>
                    )
                  })}
                </div>
                {effectiveTier ? (
                  <p className="text-xs text-muted-foreground">
                    Viewing content for {tierLabels[effectiveTier]}.
                  </p>
                ) : null}
              </>
            )}
          </CardContent>
        </Card>

        {selectedTiers.length > 0 && effectiveTier ? (
          <div
            id={`faq-tier-panel-${effectiveTier}`}
            role="tabpanel"
            aria-labelledby={`faq-tier-tab-${effectiveTier}`}
            className="space-y-4"
          >
            <InclusionSectionEditor
              sectionKey="inclusions"
              section={form.inclusions}
              activeTier={effectiveTier}
              tierLabels={tierLabels}
              onChange={updateInclusions}
              disabled={saving}
            />
            <InclusionSectionEditor
              sectionKey="exclusions"
              section={form.exclusions}
              activeTier={effectiveTier}
              tierLabels={tierLabels}
              onChange={updateExclusions}
              disabled={saving}
            />
            <FaqSectionEditor
              faqs={form.faqs}
              activeTier={effectiveTier}
              tierLabels={tierLabels}
              onChange={updateFaqs}
              disabled={saving}
            />
          </div>
        ) : null}

        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-background/95 p-3 shadow-sm backdrop-blur">
          <Button type="button" variant="outline" asChild>
            <Link
              to={`/products/${id}/itinerary`}
              onClick={(event) => {
                event.preventDefault()
                void leaveTo(`/products/${id}/itinerary`)
              }}
            >
              Back to Itinerary
            </Link>
          </Button>
          <Button type="submit" variant="outline" disabled={saving}>
            {saving ? 'Saving...' : 'Save Inclusion / Exclusion / FAQ'}
          </Button>
          <Button type="button" onClick={handleGoToMedia} disabled={saving}>
            {saving ? 'Saving...' : 'Next: Media'}
          </Button>
        </div>
      </form>
    </div>
  )
}
