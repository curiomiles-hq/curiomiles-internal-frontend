import { ArrowLeft, RefreshCw } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'

import { ApiError, errorMessage } from '@/api/client'
import { getProduct, updateProductPackages } from '@/api/products'
import { ProductStepperCard } from '@/components/product/product-stepper-card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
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
  if (selectedTiers.length === 0) {
    errors.packages = 'Select at least one package tier.'
    return { errors, packages: [] }
  }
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

  useEffect(() => {
    if (!id) {
      setLoading(false)
      setLoadError('Product not found.')
      return
    }
    const controller = new AbortController()
    let cancelled = false
    setLoading(true)
    setLoadError(null)
    getProduct(id, controller.signal)
      .then((loaded) => {
        if (cancelled) return
        setProduct(loaded)
        setLifecycle(loaded.lifecycle)
        setForm(packagesFormFromProduct(loaded))
        setFieldErrors({})
        setFormError(null)
        setSavedNotice(null)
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

  const clearFeedback = () => {
    setSavedNotice(null)
    setFormError(null)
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
    clearFeedback()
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
    clearFeedback()
    setFieldErrors((current) => {
      const next = { ...current }
      delete next[tier]
      delete next.packages
      return next
    })
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!id) return
    setSavedNotice(null)
    setFormError(null)
    const { errors, packages } = validatePackagesForm(form)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setFormError(errors.packages ?? 'Please fix the highlighted fields before saving.')
      return
    }
    setSaving(true)
    try {
      const updated = await updateProductPackages(id, packages)
      setProduct(updated)
      setLifecycle(updated.lifecycle)
      setForm(packagesFormFromProduct(updated))
      setFieldErrors({})
      setSavedNotice('Packages saved.')
    } catch (saveFailure) {
      if (
        saveFailure instanceof ApiError &&
        saveFailure.code === 'PRODUCT_PACKAGES_REQUIRED'
      ) {
        setFieldErrors({ packages: saveFailure.message })
      }
      setFormError(errorMessage(saveFailure))
    } finally {
      setSaving(false)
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
      <div className="space-y-1">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link to="/products">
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

      <ProductStepperCard currentStep={2} productId={id} lifecycle={lifecycle} />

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
                A product must include at least one package tier. Every tier is always
                stored as Budget, Standard, or Premium in the backend; change the website
                display name if you want a different label on the website.
              </p>
            </div>

            {!hasSelectedPackages && !savedNotice ? (
              <p className="rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">
                No package tiers are configured yet. Select at least one tier below.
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
            <Link to={`/products/${id}/edit`}>Back to Product Details</Link>
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save packages'}
          </Button>
        </div>
      </form>
    </div>
  )
}
