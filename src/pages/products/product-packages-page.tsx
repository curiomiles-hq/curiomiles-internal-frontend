import { ArrowLeft, RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { ApiError, errorMessage } from '@/api/client'
import { getProduct, updateProductPackages } from '@/api/products'
import {
  ProductDraftStatus,
  type DraftSaveState,
} from '@/components/product/product-draft-status'
import { ProductStepperCard } from '@/components/product/product-stepper-card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
  type Product,
  type ProductLifecycle,
  type ProductPackage,
  type ProductPackageTier,
} from './product-data'

interface TierEntry {
  enabled: boolean
  displayName: string
}

type PackagesForm = Record<ProductPackageTier, TierEntry>

function createEmptyPackagesForm(): PackagesForm {
  return {
    budget: { enabled: false, displayName: PRODUCT_PACKAGE_TIER_LABELS.budget },
    standard: { enabled: false, displayName: PRODUCT_PACKAGE_TIER_LABELS.standard },
    premium: { enabled: false, displayName: PRODUCT_PACKAGE_TIER_LABELS.premium },
  }
}

function packagesFormFromProduct(product: Product): PackagesForm {
  const form = createEmptyPackagesForm()
  for (const pkg of product.packages) {
    form[pkg.tier] = {
      enabled: true,
      displayName: pkg.displayName || PRODUCT_PACKAGE_TIER_LABELS[pkg.tier],
    }
  }
  return form
}

function validatePackagesForm(form: PackagesForm): {
  errors: Record<string, string>
  packages: ProductPackage[]
} {
  const errors: Record<string, string> = {}
  const selectedTiers = PRODUCT_PACKAGE_TIERS.filter((tier) => form[tier].enabled)
  const packages: ProductPackage[] = []
  for (const tier of selectedTiers) {
    const displayName = form[tier].displayName.trim()
    if (displayName.length < 1 || displayName.length > 60) {
      errors[tier] = 'Display name is required (max 60 characters).'
    }
    packages.push({ tier, displayName })
  }
  return { errors, packages }
}

export function ProductPackagesPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [product, setProduct] = useState<Product | null>(null)
  const [form, setForm] = useState<PackagesForm>(() => createEmptyPackagesForm())
  const [lifecycle, setLifecycle] = useState<ProductLifecycle>('draft')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)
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
        const baseForm = packagesFormFromProduct(loaded)
        const draft = readProductDraft<PackagesForm>(productDraftKey(id, 'packages'))
        const validDraft =
          draft &&
          typeof draft === 'object' &&
          PRODUCT_PACKAGE_TIERS.every(
            (tier) =>
              draft[tier] &&
              typeof draft[tier].enabled === 'boolean' &&
              typeof draft[tier].displayName === 'string',
          )
        if (validDraft) {
          setForm(draft)
          draftLoadedRef.current = true
          setDirty(true)
          setSaveState('local')
          setSavedNotice('Restored unsaved package changes.')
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

  const markDirty = () => {
    setDirty(true)
    setSavedNotice(null)
    setFormError(null)
    setSaveState((current) => (current === 'saving' ? current : 'local'))
  }

  const toggleTier = (tier: ProductPackageTier, enabled: boolean) => {
    setForm((current) => ({
      ...current,
      [tier]: {
        enabled,
        displayName:
          current[tier].displayName.trim().length > 0
            ? current[tier].displayName
            : PRODUCT_PACKAGE_TIER_LABELS[tier],
      },
    }))
    markDirty()
    setFieldErrors((current) => {
      const next = { ...current }
      delete next[tier]
      delete next.packages
      return next
    })
  }

  const updateDisplayName = (tier: ProductPackageTier, displayName: string) => {
    setForm((current) => ({
      ...current,
      [tier]: { ...current[tier], displayName },
    }))
    markDirty()
    setFieldErrors((current) => {
      const next = { ...current }
      delete next[tier]
      delete next.packages
      return next
    })
  }

  const performSave = async (options: { silent: boolean }): Promise<boolean> => {
    if (!id) return false
    const snapshot = formRef.current
    const versionAtStart = editVersionRef.current
    const { errors, packages } = validatePackagesForm(snapshot)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      if (!options.silent) {
        setFormError(errors.packages ?? 'Please fix the highlighted fields before saving.')
      }
      setSaveState('local')
      return false
    }
    setSaveState('saving')
    setSaveErrorDetail(null)
    if (!options.silent) setSaving(true)
    try {
      const updated = await updateProductPackages(id, packages)
      setProduct(updated)
      setLifecycle(updated.lifecycle)
      if (editVersionRef.current === versionAtStart) {
        setDirty(false)
        clearProductDraft(productDraftKey(id, 'packages'))
        setSaveState('saved')
      } else {
        setSaveState('local')
      }
      if (!options.silent) {
        setFormError(null)
        setSavedNotice('Packages saved.')
      }
      return true
    } catch (saveFailure) {
      if (
        saveFailure instanceof ApiError &&
        saveFailure.code === 'PRODUCT_PACKAGES_REQUIRED' &&
        !options.silent
      ) {
        setFieldErrors({ packages: saveFailure.message })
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
    writeProductDraft(productDraftKey(id, 'packages'), form)
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current)
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null
      void queueSave({ silent: true })
    }, 700)
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current)
        saveTimerRef.current = null
      }
    }
  }, [form, dirty, id])

  const leaveTo = async (path: string) => {
    if (id) {
      if (dirty) writeProductDraft(productDraftKey(id, 'packages'), formRef.current)
      const { errors } = validatePackagesForm(formRef.current)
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

  const handleGoToItinerary = async () => {
    if (!id) return
    const saved = await queueSave({ silent: false })
    if (saved) {
      navigate(`/products/${id}/itinerary`)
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

  const hasSelectedPackages = PRODUCT_PACKAGE_TIERS.some((tier) => form[tier].enabled)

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
          <h1 className="text-2xl font-semibold tracking-tight">Packages</h1>
          <p className="text-sm text-muted-foreground">
            {product
              ? `Configure the package tiers for ${product.title}.`
              : 'Configure the package tiers for this product.'}
          </p>
        </div>
        <ProductDraftStatus
          state={saveState}
          errorMessage={saveErrorDetail}
          className="sm:pt-1"
        />
      </div>

      <ProductStepperCard
        currentStep={2}
        productId={id}
        lifecycle={lifecycle}
        onNavigate={(step) => {
          if (!id || step === 2) return
          void leaveTo(
            step === 1
              ? `/products/${id}/edit`
              : step === 3
                ? `/products/${id}/itinerary`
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
          <AlertTitle>Could not save packages</AlertTitle>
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
              <h2 className="text-base font-semibold">Package Tiers</h2>
              <p className="text-sm text-muted-foreground">
                Select the package tiers for this product. At least one tier is required
                before publishing. Every tier is always stored as Budget, Standard, or
                Premium in the backend; change the website display name if you want a
                different label on the website.
              </p>
            </div>

            {!hasSelectedPackages && !savedNotice ? (
              <p className="rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">
                No package tiers are selected yet. You can save and continue to draft
                the next steps, but at least one tier is required before publishing.
              </p>
            ) : null}
            {fieldErrors.packages ? (
              <p className="text-sm text-destructive">{fieldErrors.packages}</p>
            ) : null}

            <div className="space-y-3">
              {PRODUCT_PACKAGE_TIERS.map((tier) => {
                const label = PRODUCT_PACKAGE_TIER_LABELS[tier]
                const entry = form[tier]
                return (
                  <div
                    key={tier}
                    className={cn(
                      'rounded-xl border p-4 transition-colors',
                      entry.enabled ? 'border-primary/40 bg-primary/5' : 'bg-background',
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <Checkbox
                          id={`package-tier-${tier}`}
                          checked={entry.enabled}
                          onCheckedChange={(checked) => toggleTier(tier, checked === true)}
                          disabled={saving}
                          aria-label={`Include ${label} tier`}
                        />
                        <div className="space-y-1">
                          <Label
                            htmlFor={`package-tier-${tier}`}
                            className="cursor-pointer text-sm font-medium"
                          >
                            {label}
                          </Label>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="secondary">Backend tier: {label}</Badge>
                            <span className="text-xs text-muted-foreground">
                              {entry.enabled
                                ? `Shown on website as “${entry.displayName.trim() || label}”`
                                : 'Not included in this product'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {entry.enabled ? (
                      <div className="mt-4 grid gap-2 sm:max-w-md sm:pl-7">
                        <Label htmlFor={`package-display-name-${tier}`}>
                          Website display name
                        </Label>
                        <Input
                          id={`package-display-name-${tier}`}
                          value={entry.displayName}
                          onChange={(event) => updateDisplayName(tier, event.target.value)}
                          placeholder={label}
                          maxLength={60}
                          disabled={saving}
                          aria-invalid={Boolean(fieldErrors[tier]) || undefined}
                          aria-describedby={
                            fieldErrors[tier]
                              ? `package-display-name-${tier}-error`
                              : undefined
                          }
                        />
                        {fieldErrors[tier] ? (
                          <p
                            id={`package-display-name-${tier}-error`}
                            className="text-xs text-destructive"
                          >
                            {fieldErrors[tier]}
                          </p>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            Backend mapping remains {label} even if the website name changes.
                          </p>
                        )}
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-background/95 p-3 shadow-sm backdrop-blur">
          <Button type="button" variant="outline" asChild>
            <Link
              to={`/products/${id}/edit`}
              onClick={(event) => {
                event.preventDefault()
                void leaveTo(`/products/${id}/edit`)
              }}
            >
              Back to Product Details
            </Link>
          </Button>
          <Button type="submit" variant="outline" disabled={saving}>
            {saving ? 'Saving...' : 'Save packages'}
          </Button>
          <Button type="button" onClick={handleGoToItinerary} disabled={saving}>
            {saving ? 'Saving...' : 'Next: Itinerary'}
          </Button>
        </div>
      </form>
    </div>
  )
}
