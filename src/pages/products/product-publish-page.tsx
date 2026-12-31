import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Layers,
  ListChecks,
  Loader2,
  Map,
  RefreshCw,
  Save,
  Send,
  XCircle,
} from 'lucide-react'
import { useEffect, useState, type ComponentType } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { errorMessage } from '@/api/client'
import {
  getProduct,
  getProductPublishingChecks,
  publishProduct,
  saveProductDraft,
} from '@/api/products'
import { ProductStepperCard } from '@/components/product/product-stepper-card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import {
  formatProductDate,
  type Product,
  type ProductLifecycle,
  type ProductPublishingChecklist,
  type ProductPublishingCheckStep,
} from './product-data'

const CHECK_STEPS: Array<{
  step: ProductPublishingCheckStep
  title: string
  path: string
  icon: ComponentType<{ className?: string }>
}> = [
  { step: 1, title: 'Product Details', path: 'edit', icon: FileText },
  { step: 2, title: 'Packages', path: 'packages', icon: Layers },
  { step: 3, title: 'Itinerary', path: 'itinerary', icon: Map },
  {
    step: 4,
    title: 'Inclusion / Exclusion / FAQ',
    path: 'inclusion-exclusion-faq',
    icon: ListChecks,
  },
  { step: 5, title: 'Media', path: 'media', icon: ImageIcon },
]

export function ProductPublishPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [product, setProduct] = useState<Product | null>(null)
  const [lifecycle, setLifecycle] = useState<ProductLifecycle>('draft')
  const [checks, setChecks] = useState<ProductPublishingChecklist | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [savingDraft, setSavingDraft] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [actionError, setActionError] = useState<{
    title: string
    message: string
  } | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)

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
    Promise.all([
      getProduct(id, controller.signal),
      getProductPublishingChecks(id, controller.signal),
    ])
      .then(([loadedProduct, loadedChecks]) => {
        if (cancelled) return
        setProduct(loadedProduct)
        setLifecycle(loadedProduct.lifecycle)
        setChecks(loadedChecks)
        setActionError(null)
        setActionNotice(null)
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

  const handleRefresh = async () => {
    if (!id) return
    setRefreshing(true)
    setActionError(null)
    try {
      const [loadedProduct, loadedChecks] = await Promise.all([
        getProduct(id),
        getProductPublishingChecks(id),
      ])
      setProduct(loadedProduct)
      setLifecycle(loadedProduct.lifecycle)
      setChecks(loadedChecks)
      setActionNotice('Publishing checks refreshed.')
    } catch (refreshFailure) {
      setActionError({
        title: 'Could not refresh publishing checks',
        message: errorMessage(refreshFailure),
      })
    } finally {
      setRefreshing(false)
    }
  }

  const handleSaveDraft = async () => {
    if (!id) return
    setSavingDraft(true)
    setActionError(null)
    setActionNotice(null)
    try {
      const updated = await saveProductDraft(id)
      setProduct(updated)
      setLifecycle(updated.lifecycle)
      try {
        setChecks(await getProductPublishingChecks(id))
      } catch {
        // The saved draft is still valid even if refreshing checks fails.
      }
      setActionNotice('Product saved as draft.')
    } catch (saveFailure) {
      setActionError({
        title: 'Could not save draft',
        message: errorMessage(saveFailure),
      })
    } finally {
      setSavingDraft(false)
    }
  }

  const handlePublish = async () => {
    if (!id) return
    setPublishing(true)
    setActionError(null)
    setActionNotice(null)
    try {
      const updated = await publishProduct(id)
      setProduct(updated)
      setLifecycle(updated.lifecycle)
      try {
        setChecks(await getProductPublishingChecks(id))
      } catch {
        // Publishing succeeded; checks can be refreshed again later.
      }
      setActionNotice('Product published successfully.')
    } catch (publishFailure) {
      setActionError({
        title: 'Could not publish product',
        message: errorMessage(publishFailure),
      })
    } finally {
      setPublishing(false)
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

  const isPublished = lifecycle === 'published'
  const canPublish = !isPublished && Boolean(checks?.ready)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <Button variant="ghost" size="sm" asChild className="-ml-2">
            <Link to="/products">
              <ArrowLeft />
              Back to Products
            </Link>
          </Button>
          <h1 className="text-2xl font-semibold tracking-tight">Publish</h1>
          <p className="text-sm text-muted-foreground">
            {product
              ? `Review publishing checks for ${product.title} before publishing.`
              : 'Review publishing checks before publishing this product.'}
          </p>
        </div>
        {checks ? (
          <Badge
            variant={checks.ready ? 'default' : 'secondary'}
            className="sm:mt-1"
          >
            {checks.ready
              ? 'Ready to publish'
              : `${checks.passed} of ${checks.total} checks passed`}
          </Badge>
        ) : null}
      </div>

      <ProductStepperCard
        currentStep={6}
        productId={id}
        lifecycle={lifecycle}
        onNavigate={(step) => {
          if (!id || step === 6) return
          const segment =
            step === 1
              ? 'edit'
              : step === 2
                ? 'packages'
                : step === 3
                  ? 'itinerary'
                  : step === 4
                    ? 'inclusion-exclusion-faq'
                    : 'media'
          navigate(`/products/${id}/${segment}`)
        }}
      />

      {actionError ? (
        <Alert variant="destructive">
          <AlertTitle>{actionError.title}</AlertTitle>
          <AlertDescription>{actionError.message}</AlertDescription>
        </Alert>
      ) : null}
      {actionNotice ? (
        <Alert>
          <AlertDescription>{actionNotice}</AlertDescription>
        </Alert>
      ) : null}
      {isPublished && !actionNotice ? (
        <Alert>
          <AlertTitle>Published</AlertTitle>
          <AlertDescription>
            This product is already published
            {product?.publishedAt
              ? ` on ${formatProductDate(product.publishedAt)}`
              : ''}
            .
          </AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <ListChecks className="size-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold">Publishing Checks</h2>
                <p className="text-sm text-muted-foreground">
                  All required data must be complete before this product can be
                  published.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleRefresh()}
              disabled={refreshing || savingDraft || publishing}
            >
              <RefreshCw className={refreshing ? 'animate-spin' : undefined} />
              Refresh
            </Button>
          </div>

          {checks ? (
            <>
              <div
                role="progressbar"
                aria-label="Publishing checks progress"
                aria-valuemin={0}
                aria-valuemax={checks.total}
                aria-valuenow={checks.passed}
                className="h-2 w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className={cn(
                    'h-full transition-all',
                    checks.ready ? 'bg-primary' : 'bg-amber-500',
                  )}
                  style={{
                    width: `${checks.total === 0 ? 0 : Math.round((checks.passed / checks.total) * 100)}%`,
                  }}
                />
              </div>
              <p
                className={cn(
                  'text-sm',
                  checks.ready
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-muted-foreground',
                )}
              >
                {checks.ready
                  ? 'All publishing checks passed. You can publish this product now.'
                  : 'Complete the missing items below, save changes on each step, then refresh this page.'}
              </p>
            </>
          ) : null}
        </CardContent>
      </Card>

      {checks ? (
        <div className="space-y-4" aria-label="Publishing check details">
          {CHECK_STEPS.map(({ step, title, path, icon: Icon }) => {
            const stepChecks = checks.checks.filter((check) => check.step === step)
            if (stepChecks.length === 0) return null
            const failedCount = stepChecks.filter((check) => !check.passed).length
            return (
              <Card key={step}>
                <CardContent className="space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                        <Icon className="size-4" />
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold">
                          Step {step}: {title}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {failedCount === 0
                            ? 'All checks passed for this step.'
                            : `${failedCount} ${failedCount === 1 ? 'check needs' : 'checks need'} attention.`}
                        </p>
                      </div>
                    </div>
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/products/${id}/${path}`}>Open Step {step}</Link>
                    </Button>
                  </div>

                  <ul className="space-y-2">
                    {stepChecks.map((check) => (
                      <li
                        key={check.key}
                        className={cn(
                          'flex items-start gap-2.5 rounded-lg border p-3',
                          check.passed
                            ? 'bg-background'
                            : 'border-destructive/40 bg-destructive/5',
                        )}
                      >
                        {check.passed ? (
                          <CheckCircle2
                            className="mt-0.5 size-4 shrink-0 text-emerald-600"
                            aria-hidden="true"
                          />
                        ) : (
                          <XCircle
                            className="mt-0.5 size-4 shrink-0 text-destructive"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">{check.label}</p>
                          <p className="text-xs text-muted-foreground">{check.message}</p>
                        </div>
                        <Badge variant={check.passed ? 'secondary' : 'destructive'}>
                          {check.passed ? 'Complete' : 'Missing'}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : null}

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-background/95 p-3 shadow-sm backdrop-blur">
        {!isPublished && checks && !checks.ready ? (
          <p className="mr-auto text-xs text-muted-foreground">
            Complete all publishing checks to enable Publish.
          </p>
        ) : null}
        <Button
          type="button"
          variant="outline"
          onClick={() => void handleSaveDraft()}
          disabled={!product || isPublished || savingDraft || publishing}
        >
          {savingDraft ? <Loader2 className="animate-spin" /> : <Save />}
          {savingDraft ? 'Saving...' : 'Save Draft'}
        </Button>
        <Button
          type="button"
          onClick={() => void handlePublish()}
          disabled={!product || !canPublish || publishing || savingDraft}
          title={
            !isPublished && checks && !checks.ready
              ? 'Complete all publishing checks to publish.'
              : undefined
          }
        >
          {publishing ? <Loader2 className="animate-spin" /> : <Send />}
          {isPublished ? 'Published' : publishing ? 'Publishing...' : 'Publish'}
        </Button>
      </div>
    </div>
  )
}
