import {
  ArrowLeft,
  BedDouble,
  BusFront,
  CalendarDays,
  Flag,
  Film,
  Layers,
  ListChecks,
  MapPin,
  Pencil,
  RefreshCw,
  Send,
  Star,
  StickyNote,
  UtensilsCrossed,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'

import { errorMessage } from '@/api/client'
import { getProduct } from '@/api/products'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatAspectRatio, formatDimensions, formatDuration } from '@/lib/media-info'
import { cn } from '@/lib/utils'
import {
  DEPARTURE_MODE_LABELS,
  LIFECYCLE_LABELS,
  OPERATED_BY_LABELS,
  PRODUCT_ITINERARY_START_END_OPTIONS,
  PRODUCT_MEAL_OPTIONS,
  PRODUCT_MEDIA_COVER_LABELS,
  PRODUCT_PACKAGE_TIER_LABELS,
  PRODUCT_TRANSFER_MODE_OPTIONS,
  PRODUCT_TYPE_LABELS,
  VISIBILITY_LABELS,
  formatProductDate,
  selectedProductPackageTiers,
  type Product,
  type ProductItinerary,
  type ProductItineraryDay,
  type ProductItineraryItem,
  type ProductMediaViewport,
  type ProductPackageTier,
} from './product-data'

function ReadOnlyField({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('min-w-0 space-y-1', className)}>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words">{children}</dd>
    </div>
  )
}

function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
      {children}
    </div>
  )
}

function dayHeading(day: ProductItineraryDay): string {
  if (day.kind === 'start') return 'Start Day'
  if (day.kind === 'end') return 'End Day'
  return `Day ${day.dayNumber}`
}

function formatActivityDuration(minutes: number): string {
  if (!minutes) return ''
  const hours = Math.floor(minutes / 60)
  const remaining = minutes % 60
  if (hours > 0 && remaining > 0) return `${hours} h ${remaining} min`
  if (hours > 0) return `${hours} h`
  return `${remaining} min`
}

function transferModeLabel(mode: string): string {
  return PRODUCT_TRANSFER_MODE_OPTIONS.find((option) => option.value === mode)?.label ?? mode
}

function mealLabel(meal: string): string {
  return PRODUCT_MEAL_OPTIONS.find((option) => option.value === meal)?.label ?? meal
}

function ItineraryItemRow({
  item,
  index,
}: {
  item: ProductItineraryItem
  index: number
}) {
  const icon = (() => {
    switch (item.type) {
      case 'stay':
        return <BedDouble className="size-4 shrink-0 text-muted-foreground" />
      case 'transfer':
        return <BusFront className="size-4 shrink-0 text-muted-foreground" />
      case 'activity':
        return <Flag className="size-4 shrink-0 text-muted-foreground" />
      case 'note':
        return <StickyNote className="size-4 shrink-0 text-muted-foreground" />
      case 'meals':
        return <UtensilsCrossed className="size-4 shrink-0 text-muted-foreground" />
    }
  })()

  return (
    <li className="flex items-start gap-2.5 rounded-lg border bg-background p-3">
      <span className="mt-0.5">{icon}</span>
      <div className="min-w-0 flex-1 space-y-1">
        {item.type === 'stay' ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary">Stay</Badge>
              <Badge variant="outline" className="font-normal text-muted-foreground">
                from Stays
              </Badge>
            </div>
            <p className="text-sm font-medium">{item.name}</p>
            <p className="text-xs text-muted-foreground">
              {[
                item.starRating ? `${item.starRating}★` : '',
                item.typeName,
                [item.destination, item.location].filter(Boolean).join(', '),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </>
        ) : null}
        {item.type === 'transfer' ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary">Transfer</Badge>
              <Badge variant="outline" className="font-normal text-muted-foreground">
                made on this trip
              </Badge>
            </div>
            <p className="text-sm font-medium">
              {item.startName} → {item.endName} · {transferModeLabel(item.mode)}
            </p>
            <p className="text-xs text-muted-foreground">
              {item.startDestinationName} → {item.endDestinationName}
            </p>
          </>
        ) : null}
        {item.type === 'activity' ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary">Activity</Badge>
              <Badge variant="outline" className="font-normal text-muted-foreground">
                from Activities
              </Badge>
              {item.leisure ? <Badge variant="outline">Leisure</Badge> : null}
            </div>
            <p className="text-sm font-medium">
              {item.name}
              {formatActivityDuration(item.durationMinutes)
                ? ` · ${formatActivityDuration(item.durationMinutes)}`
                : ''}
            </p>
            <p className="text-xs text-muted-foreground">
              {[item.destination, item.categoryName].filter(Boolean).join(' · ')}
            </p>
            {item.leisure ? (
              <p className="text-xs text-muted-foreground">
                Customer does this activity on their own.
              </p>
            ) : null}
          </>
        ) : null}
        {item.type === 'note' ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary">Note</Badge>
              <Badge variant="outline" className="font-normal text-muted-foreground">
                typed here
              </Badge>
            </div>
            <p className="text-sm break-words whitespace-pre-wrap">{item.note}</p>
          </>
        ) : null}
        {item.type === 'meals' ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary">Meals</Badge>
              <Badge variant="outline" className="font-normal text-muted-foreground">
                typed here
              </Badge>
            </div>
            <p className="text-sm">
              {item.meals.length > 0
                ? item.meals.map(mealLabel).join(', ')
                : 'No meals selected'}
            </p>
          </>
        ) : null}
      </div>
      <span className="text-xs text-muted-foreground">{index + 1}</span>
    </li>
  )
}

function ReadOnlyItinerary({
  itinerary,
  selectedTiers,
  tierLabels,
}: {
  itinerary: ProductItinerary
  selectedTiers: ProductPackageTier[]
  tierLabels: Record<ProductPackageTier, string>
}) {
  const [activeTiers, setActiveTiers] = useState<Record<string, ProductPackageTier>>({})
  const patternLabel =
    PRODUCT_ITINERARY_START_END_OPTIONS.find(
      (option) => option.value === itinerary.startEndType,
    )?.label ?? itinerary.startEndType

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">Trip pattern</Badge>
        <span className="text-sm">{patternLabel}</span>
        <span className="text-xs text-muted-foreground">
          · {itinerary.days.length} {itinerary.days.length === 1 ? 'day' : 'days'}
        </span>
      </div>

      {itinerary.days.length === 0 ? (
        <EmptyState>No itinerary days saved.</EmptyState>
      ) : (
        itinerary.days.map((day) => {
          const stored = activeTiers[day.key]
          const activeTier =
            stored && selectedTiers.includes(stored) ? stored : selectedTiers[0]
          const heading = dayHeading(day)
          const overnightLabel = day.kind === 'day' ? 'Overnight In' : 'Journey Ends In'
          const overnightName =
            day.overnightDestinationName ??
            (day.overnightDestinationId ? day.overnightDestinationId : null)
          return (
            <Card key={day.key} className="bg-muted/20">
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold">
                      {heading} · {day.title}
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      {overnightLabel}: {overnightName ?? '—'}
                    </p>
                  </div>
                  {day.kind !== 'day' ? (
                    <Badge variant="outline">
                      {day.kind === 'start' ? 'Overnight journey start' : 'End day'}
                    </Badge>
                  ) : null}
                </div>

                {day.description ? (
                  <p className="text-sm whitespace-pre-wrap text-muted-foreground break-words">
                    {day.description}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">No description.</p>
                )}

                {selectedTiers.length === 0 ? (
                  <EmptyState>No package tiers selected yet.</EmptyState>
                ) : activeTier ? (
                  <div className="space-y-2.5">
                    <div
                      role="tablist"
                      aria-label={`${heading} tiers`}
                      className="flex flex-wrap items-end gap-4 border-b"
                    >
                      {selectedTiers.map((tier) => {
                        const active = activeTier === tier
                        const count = day.tiers[tier].items.length
                        return (
                          <button
                            key={tier}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() =>
                              setActiveTiers((current) => ({
                                ...current,
                                [day.key]: tier,
                              }))
                            }
                            className={cn(
                              'relative flex items-center gap-2 pb-2 text-sm transition-colors',
                              active
                                ? 'font-medium text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary'
                                : 'text-muted-foreground hover:text-foreground',
                            )}
                          >
                            {tierLabels[tier]}
                            <span className="text-xs font-normal text-muted-foreground">
                              {count} {count === 1 ? 'item' : 'items'}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                    {day.tiers[activeTier].items.length === 0 ? (
                      <EmptyState>
                        No items added for {tierLabels[activeTier]}.
                      </EmptyState>
                    ) : (
                      <ol className="space-y-2">
                        {day.tiers[activeTier].items.map((item, index) => (
                          <ItineraryItemRow key={index} item={item} index={index} />
                        ))}
                      </ol>
                    )}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          )
        })
      )}
    </div>
  )
}

function MediaViewportReadOnly({
  label,
  viewport,
}: {
  label: string
  viewport: ProductMediaViewport
}) {
  const cover = viewport.cover
  return (
    <Card className="bg-muted/20">
      <CardContent className="space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold">{label} media</h4>
          <Badge variant="outline">
            {viewport.items.length} {viewport.items.length === 1 ? 'image' : 'images'}
          </Badge>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Star className="size-4 text-primary" />
            <span className="text-xs font-medium text-muted-foreground">
              {label} cover
            </span>
            {cover ? (
              <Badge variant="secondary">{PRODUCT_MEDIA_COVER_LABELS[cover.type]}</Badge>
            ) : (
              <Badge variant="outline">No cover</Badge>
            )}
          </div>
          {!cover ? (
            <EmptyState>No {label.toLowerCase()} cover selected.</EmptyState>
          ) : cover.type === 'video' ? (
            <div className="flex flex-col gap-3 rounded-lg border bg-background p-3 sm:flex-row sm:items-center">
              <div className="w-full overflow-hidden rounded-lg border bg-black sm:w-64">
                {cover.items[0]?.url ? (
                  <video
                    src={cover.items[0].url}
                    controls
                    playsInline
                    preload="metadata"
                    className="aspect-video w-full object-cover"
                  />
                ) : (
                  <div className="grid aspect-video w-full place-items-center text-xs text-muted-foreground">
                    Video unavailable
                  </div>
                )}
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-medium break-words">
                  {cover.items[0]?.title ?? 'Video cover'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {cover.items[0]?.url
                    ? [
                        formatDimensions(
                          cover.items[0].width,
                          cover.items[0].height,
                        ),
                        formatAspectRatio(
                          cover.items[0].width,
                          cover.items[0].height,
                        ),
                        formatDuration(cover.items[0].durationSeconds),
                      ].join(' · ')
                    : 'No video details available.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {cover.type === 'image_carousel' ? (
                <p className="text-xs text-muted-foreground">
                  Carousel order: {cover.items.length} images
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                {cover.items.map((asset, index) => (
                  <div
                    key={asset.id}
                    className="relative w-28 overflow-hidden rounded-lg border bg-muted"
                  >
                    {asset.url ? (
                      <img
                        src={asset.url}
                        alt={asset.alt || asset.title}
                        className="aspect-[16/9] w-full object-cover"
                      />
                    ) : (
                      <div className="grid aspect-[16/9] w-full place-items-center text-[10px] text-muted-foreground">
                        Image unavailable
                      </div>
                    )}
                    {cover.items.length > 1 ? (
                      <span className="absolute top-1 left-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
                        {index + 1}
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            {label} images
          </p>
          {viewport.items.length === 0 ? (
            <EmptyState>No {label.toLowerCase()} images added.</EmptyState>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {viewport.items.map((asset, index) => (
                <div
                  key={asset.id}
                  className="overflow-hidden rounded-xl border bg-background"
                >
                  <div className="aspect-[16/9] bg-muted">
                    {asset.url ? (
                      <img
                        src={asset.url}
                        alt={asset.alt || asset.title}
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-xs text-muted-foreground">
                        Image unavailable
                      </div>
                    )}
                  </div>
                  <div className="space-y-0.5 p-2.5">
                    <p className="truncate text-sm font-medium" title={asset.title}>
                      {index + 1}. {asset.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDimensions(asset.width, asset.height)} ·{' '}
                      {formatAspectRatio(asset.width, asset.height)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export function ProductViewPage() {
  const { id } = useParams<{ id: string }>()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [activeFaqTier, setActiveFaqTier] = useState<ProductPackageTier>('budget')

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
        setActiveFaqTier('budget')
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

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-5 w-80" />
        </div>
        <Skeleton className="h-56 w-full rounded-xl" />
        <Skeleton className="h-56 w-full rounded-xl" />
      </div>
    )
  }

  if (loadError || !product || !id) {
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

  const selectedTiers = selectedProductPackageTiers(product)
  const tierLabel = (tier: ProductPackageTier): string =>
    product.packages.find((pkg) => pkg.tier === tier)?.displayName ||
    PRODUCT_PACKAGE_TIER_LABELS[tier]
  const tierLabels: Record<ProductPackageTier, string> = {
    budget: tierLabel('budget'),
    standard: tierLabel('standard'),
    premium: tierLabel('premium'),
  }
  const effectiveFaqTier = selectedTiers.includes(activeFaqTier)
    ? activeFaqTier
    : selectedTiers[0]
  const content = product.inclusionExclusionFaq
  const faqTierContent = effectiveFaqTier ? content?.inclusions.tiers[effectiveFaqTier] : null
  const exclusionTierContent = effectiveFaqTier
    ? content?.exclusions.tiers[effectiveFaqTier]
    : null
  const faqList = effectiveFaqTier ? content?.faqs.tiers[effectiveFaqTier] : null

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link to="/products">
            <ArrowLeft />
            Back to Products
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{product.title}</h1>
            <Badge variant="outline">Read-only</Badge>
            <Badge variant={product.lifecycle === 'published' ? 'default' : 'secondary'}>
              {LIFECYCLE_LABELS[product.lifecycle]}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {product.productCode} · {product.tripUrl}
          </p>
          <p className="text-xs text-muted-foreground">
            Read-only view. Use Edit Product to make changes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {product.lifecycle === 'draft' ? (
            <Button asChild variant="outline">
              <Link to={`/products/${id}/publish`}>
                <Send />
                Review &amp; Publish
              </Link>
            </Button>
          ) : null}
          <Button asChild>
            <Link to={`/products/${id}/edit`}>
              <Pencil />
              Edit Product
            </Link>
          </Button>
        </div>
      </div>

      <section aria-label="Product Details" className="space-y-3">
        <Card>
          <CardContent className="space-y-4 p-5">
            <div className="flex items-start gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <CalendarDays className="size-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold">Product Details</h2>
                <p className="text-sm text-muted-foreground">
                  Core details and search &amp; sharing information.
                </p>
              </div>
            </div>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <ReadOnlyField label="Title">{product.title}</ReadOnlyField>
              <ReadOnlyField label="Slug">
                <span className="break-all">{product.slug}</span>
              </ReadOnlyField>
              <ReadOnlyField label="Product code">{product.productCode}</ReadOnlyField>
              <ReadOnlyField label="Operated by">
                {OPERATED_BY_LABELS[product.operatedBy]}
                {product.operatedBy === 'dmc' ? (
                  <span className="block text-xs text-muted-foreground">
                    {product.dmcName} · {product.productLink}
                  </span>
                ) : null}
              </ReadOnlyField>
              <ReadOnlyField label="Visibility">
                {VISIBILITY_LABELS[product.visibility]}
              </ReadOnlyField>
              <ReadOnlyField label="Lifecycle">
                {LIFECYCLE_LABELS[product.lifecycle]}
              </ReadOnlyField>
              <ReadOnlyField label="Product type">
                {PRODUCT_TYPE_LABELS[product.productType]}
              </ReadOnlyField>
              <ReadOnlyField label="Departure mode">
                {DEPARTURE_MODE_LABELS[product.departureMode]}
              </ReadOnlyField>
              <ReadOnlyField label="Women only">
                {product.womenOnly ? 'Yes' : 'No'}
              </ReadOnlyField>
              <ReadOnlyField label="Destinations" className="sm:col-span-2">
                {product.destinations.length === 0 ? (
                  '—'
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {product.destinations.map((destination) => (
                      <Badge
                        key={destination.id}
                        variant={destination.isPrimary ? 'default' : 'outline'}
                      >
                        <MapPin className="size-3" />
                        {destination.name}
                        {destination.isPrimary ? ' · Primary' : ''}
                      </Badge>
                    ))}
                  </div>
                )}
              </ReadOnlyField>
              <ReadOnlyField label="Start → End">
                {product.startPoint || '—'} → {product.endPoint || '—'}
              </ReadOnlyField>
              <ReadOnlyField label="Age range">
                {product.minAge}–{product.maxAge} years
              </ReadOnlyField>
              <ReadOnlyField label="Group size">
                {product.minGroupSize}–{product.maxGroupSize} persons
              </ReadOnlyField>
              <ReadOnlyField label="Built around an event">
                {product.eventActivityName ?? '—'}
              </ReadOnlyField>
              <ReadOnlyField label="Who it's for">
                {product.audiences.length > 0
                  ? product.audiences.map((item) => item.name).join(', ')
                  : '—'}
              </ReadOnlyField>
              <ReadOnlyField label="Product themes">
                {product.themes.length > 0
                  ? product.themes.map((item) => item.name).join(', ')
                  : '—'}
              </ReadOnlyField>
              <ReadOnlyField label="Meta title">{product.metaTitle || '—'}</ReadOnlyField>
              <ReadOnlyField label="Meta description" className="sm:col-span-2">
                {product.metaDescription || '—'}
              </ReadOnlyField>
              <ReadOnlyField label="Vibe of this Product">
                {product.vibeTitle}
              </ReadOnlyField>
              <ReadOnlyField label="Activity categories" className="sm:col-span-2">
                {product.activityRatings.length === 0 ? (
                  '—'
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {product.activityRatings.map((rating) => (
                      <Badge key={rating.categoryId} variant="secondary">
                        <Star className="size-3" />
                        {rating.categoryName} · {rating.stars}/5
                      </Badge>
                    ))}
                  </div>
                )}
              </ReadOnlyField>
              <ReadOnlyField label="Created">{formatProductDate(product.createdAt)}</ReadOnlyField>
              <ReadOnlyField label="Updated">{formatProductDate(product.updatedAt)}</ReadOnlyField>
              {product.publishedAt ? (
                <ReadOnlyField label="Published">
                  {formatProductDate(product.publishedAt)}
                </ReadOnlyField>
              ) : null}
            </dl>
          </CardContent>
        </Card>
      </section>

      <section aria-label="Packages" className="space-y-3">
        <Card>
          <CardContent className="space-y-4 p-5">
            <div className="flex items-start gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <Layers className="size-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold">Packages</h2>
                <p className="text-sm text-muted-foreground">
                  Configured package tiers for this product.
                </p>
              </div>
            </div>
            {product.packages.length === 0 ? (
              <EmptyState>No package tiers selected yet.</EmptyState>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {product.packages.map((pkg) => (
                  <div key={pkg.tier} className="rounded-xl border p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium">{pkg.displayName}</p>
                      <Badge variant="secondary">
                        Backend tier: {PRODUCT_PACKAGE_TIER_LABELS[pkg.tier]}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Canonical tier: {PRODUCT_PACKAGE_TIER_LABELS[pkg.tier]}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <section aria-label="Itinerary" className="space-y-3">
        <Card>
          <CardContent className="space-y-4 p-5">
            <div className="flex items-start gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <MapPin className="size-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold">Itinerary</h2>
                <p className="text-sm text-muted-foreground">
                  Shared day-wise itinerary with tier-specific details.
                </p>
              </div>
            </div>
            {product.itinerary ? (
              <ReadOnlyItinerary
                itinerary={product.itinerary}
                selectedTiers={selectedTiers}
                tierLabels={tierLabels}
              />
            ) : (
              <EmptyState>Itinerary not saved yet.</EmptyState>
            )}
          </CardContent>
        </Card>
      </section>

      <section aria-label="Inclusion / Exclusion / FAQ" className="space-y-3">
        <Card>
          <CardContent className="space-y-4 p-5">
            <div className="flex items-start gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <ListChecks className="size-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold">Inclusion / Exclusion / FAQ</h2>
                <p className="text-sm text-muted-foreground">
                  Inclusions, exclusions, special notes, and frequently asked questions.
                </p>
              </div>
            </div>

            {!content ? (
              <EmptyState>Inclusion / exclusion / FAQ details not added yet.</EmptyState>
            ) : selectedTiers.length === 0 ? (
              <EmptyState>No package tiers selected yet.</EmptyState>
            ) : (
              <>
                <div
                  role="tablist"
                  aria-label="Inclusion, exclusion, and FAQ package tiers"
                  className="flex flex-wrap items-end gap-4 border-b"
                >
                  {selectedTiers.map((tier) => {
                    const active = effectiveFaqTier === tier
                    return (
                      <button
                        key={tier}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveFaqTier(tier)}
                        className={cn(
                          'relative pb-2 text-sm transition-colors',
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
                {effectiveFaqTier && faqTierContent && exclusionTierContent && faqList ? (
                  <div className="space-y-4">
                    <div className="space-y-3 rounded-xl border p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold">Inclusions</h3>
                        {content.inclusions.sameForAll ? (
                          <Badge variant="secondary">Same for all packages</Badge>
                        ) : null}
                        <Badge variant="outline">
                          {faqTierContent.items.length} items
                        </Badge>
                      </div>
                      {faqTierContent.items.length === 0 ? (
                        <EmptyState>No inclusions added.</EmptyState>
                      ) : (
                        <ol className="list-decimal space-y-1.5 pl-5 text-sm">
                          {faqTierContent.items.map((item, index) => (
                            <li key={`${index}-${item}`}>{item}</li>
                          ))}
                        </ol>
                      )}
                      {faqTierContent.specialNotes.length > 0 ? (
                        <div className="space-y-2 pt-2">
                          <p className="text-xs font-medium text-muted-foreground">
                            Special Notes
                          </p>
                          <ul className="space-y-2">
                            {faqTierContent.specialNotes.map((note, index) => (
                              <li
                                key={`${index}-${note.heading}`}
                                className="rounded-lg border bg-background p-3"
                              >
                                <p className="text-sm font-medium">{note.heading}</p>
                                <p className="text-sm whitespace-pre-wrap text-muted-foreground">
                                  {note.summary}
                                </p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>

                    <div className="space-y-3 rounded-xl border p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold">Exclusions</h3>
                        {content.exclusions.sameForAll ? (
                          <Badge variant="secondary">Same for all packages</Badge>
                        ) : null}
                        <Badge variant="outline">
                          {exclusionTierContent.items.length} items
                        </Badge>
                      </div>
                      {exclusionTierContent.items.length === 0 ? (
                        <EmptyState>No exclusions added.</EmptyState>
                      ) : (
                        <ol className="list-decimal space-y-1.5 pl-5 text-sm">
                          {exclusionTierContent.items.map((item, index) => (
                            <li key={`${index}-${item}`}>{item}</li>
                          ))}
                        </ol>
                      )}
                      {exclusionTierContent.specialNotes.length > 0 ? (
                        <div className="space-y-2 pt-2">
                          <p className="text-xs font-medium text-muted-foreground">
                            Special Notes
                          </p>
                          <ul className="space-y-2">
                            {exclusionTierContent.specialNotes.map((note, index) => (
                              <li
                                key={`${index}-${note.heading}`}
                                className="rounded-lg border bg-background p-3"
                              >
                                <p className="text-sm font-medium">{note.heading}</p>
                                <p className="text-sm whitespace-pre-wrap text-muted-foreground">
                                  {note.summary}
                                </p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>

                    <div className="space-y-3 rounded-xl border p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold">Frequently Asked Questions</h3>
                        {content.faqs.sameForAll ? (
                          <Badge variant="secondary">Same FAQ for all tiers</Badge>
                        ) : null}
                        <Badge variant="outline">{faqList.length} FAQs</Badge>
                      </div>
                      {faqList.length === 0 ? (
                        <EmptyState>No FAQs added.</EmptyState>
                      ) : (
                        <ol className="space-y-2">
                          {faqList.map((faq, index) => (
                            <li
                              key={`${index}-${faq.question}`}
                              className="rounded-lg border bg-background p-3"
                            >
                              <p className="text-sm font-medium">{faq.question}</p>
                              <p className="text-sm whitespace-pre-wrap text-muted-foreground">
                                {faq.answer}
                              </p>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </CardContent>
        </Card>
      </section>

      <section aria-label="Media" className="space-y-3">
        <Card>
          <CardContent className="space-y-4 p-5">
            <div className="flex items-start gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <Film className="size-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold">Media</h2>
                <p className="text-sm text-muted-foreground">
                  Desktop and mobile images and covers.
                </p>
              </div>
            </div>
            {product.media ? (
              <div className="space-y-4">
                <MediaViewportReadOnly label="Desktop" viewport={product.media.desktop} />
                <MediaViewportReadOnly label="Mobile" viewport={product.media.mobile} />
              </div>
            ) : (
              <EmptyState>Media not added yet.</EmptyState>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
