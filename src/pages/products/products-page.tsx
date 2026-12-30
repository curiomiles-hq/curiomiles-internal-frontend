import { Layers, Pencil, Plus, RefreshCw, Search, Send, Settings2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { errorMessage } from '@/api/client'
import { listProducts, publishProduct } from '@/api/products'
import { ProductOptionsDialog } from '@/components/product/product-options-dialog'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DEPARTURE_MODE_LABELS,
  LIFECYCLE_LABELS,
  OPERATED_BY_LABELS,
  PRODUCT_PACKAGE_TIER_LABELS,
  PRODUCT_TYPE_LABELS,
  VISIBILITY_LABELS,
  formatProductDate,
  type Product,
  type ProductDepartureMode,
  type ProductLifecycle,
  type ProductListMeta,
  type ProductOperatedBy,
  type ProductType,
  type ProductVisibility,
} from './product-data'

const PAGE_SIZE = 9

type LifecycleFilter = 'all' | ProductLifecycle
type VisibilityFilter = 'all' | ProductVisibility
type OperatedByFilter = 'all' | ProductOperatedBy
type ProductTypeFilter = 'all' | ProductType
type DepartureModeFilter = 'all' | ProductDepartureMode

function destinationSummary(product: Product): { short: string; full: string } {
  if (product.destinations.length === 0) return { short: '—', full: '—' }
  const primary = product.destinations.find((item) => item.isPrimary)
  const full = product.destinations
    .map((item) => `${item.name}${item.isPrimary ? ' (primary)' : ''}`)
    .join(', ')
  if (product.destinations.length === 1) {
    return { short: primary?.name ?? product.destinations[0]!.name, full }
  }
  return {
    short: `${primary?.name ?? product.destinations[0]!.name} (primary) +${
      product.destinations.length - 1
    } more`,
    full,
  }
}

function packageSummary(product: Product): string {
  if (product.packages.length === 0) return 'Not configured'
  return product.packages
    .map((pkg) => {
      const canonical = PRODUCT_PACKAGE_TIER_LABELS[pkg.tier]
      return pkg.displayName === canonical ? canonical : `${pkg.displayName} (${canonical})`
    })
    .join(', ')
}

function joinNames(items: Array<{ name: string }>): string {
  return items.length > 0 ? items.map((item) => item.name).join(', ') : '—'
}

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [meta, setMeta] = useState<ProductListMeta | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [revision, setRevision] = useState(0)
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [lifecycleFilter, setLifecycleFilter] = useState<LifecycleFilter>('all')
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>('all')
  const [operatedByFilter, setOperatedByFilter] = useState<OperatedByFilter>('all')
  const [productTypeFilter, setProductTypeFilter] = useState<ProductTypeFilter>('all')
  const [departureModeFilter, setDepartureModeFilter] = useState<DepartureModeFilter>('all')
  const [optionsOpen, setOptionsOpen] = useState(false)
  const [publishingId, setPublishingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query)
      setPage(1)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    setLoading(true)
    setError(null)
    listProducts(
      {
        page,
        limit: PAGE_SIZE,
        q: debouncedQuery.trim() || undefined,
        lifecycle: lifecycleFilter === 'all' ? undefined : lifecycleFilter,
        visibility: visibilityFilter === 'all' ? undefined : visibilityFilter,
        operatedBy: operatedByFilter === 'all' ? undefined : operatedByFilter,
        productType: productTypeFilter === 'all' ? undefined : productTypeFilter,
        departureMode: departureModeFilter === 'all' ? undefined : departureModeFilter,
      },
      controller.signal,
    )
      .then((result) => {
        if (cancelled) return
        if (result.meta.totalPages > 0 && page > result.meta.totalPages) {
          setPage(result.meta.totalPages)
          return
        }
        setProducts(result.data)
        setMeta(result.meta)
      })
      .catch((loadError: unknown) => {
        if (cancelled) return
        if (loadError instanceof DOMException && loadError.name === 'AbortError') return
        setError(errorMessage(loadError))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [
    page,
    debouncedQuery,
    lifecycleFilter,
    visibilityFilter,
    operatedByFilter,
    productTypeFilter,
    departureModeFilter,
    revision,
  ])

  const hasFilters =
    query.trim().length > 0 ||
    lifecycleFilter !== 'all' ||
    visibilityFilter !== 'all' ||
    operatedByFilter !== 'all' ||
    productTypeFilter !== 'all' ||
    departureModeFilter !== 'all'

  const resetFilters = () => {
    setQuery('')
    setDebouncedQuery('')
    setLifecycleFilter('all')
    setVisibilityFilter('all')
    setOperatedByFilter('all')
    setProductTypeFilter('all')
    setDepartureModeFilter('all')
    setPage(1)
  }

  const handlePublish = async (product: Product) => {
    setPublishingId(product.id)
    setActionError(null)
    setActionNotice(null)
    try {
      const updated = await publishProduct(product.id)
      if (lifecycleFilter === 'draft') {
        setRevision((value) => value + 1)
      } else {
        setProducts((current) =>
          current.map((item) => (item.id === updated.id ? updated : item)),
        )
      }
      setActionNotice(`Published “${updated.title}”.`)
    } catch (publishFailure) {
      setActionError(errorMessage(publishFailure))
    } finally {
      setPublishingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
          <p className="text-sm text-muted-foreground">
            Search, filter, and manage the products in your catalogue.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" onClick={() => setOptionsOpen(true)}>
            <Settings2 />
            Manage options
          </Button>
          <Button asChild>
            <Link to="/products/new">
              <Plus />
              Add a Product
            </Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by title, slug, or product code"
              className="pl-8"
              aria-label="Search products"
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            <Select
              value={lifecycleFilter}
              onValueChange={(value) => {
                setLifecycleFilter(value as LifecycleFilter)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-full" aria-label="Filter by lifecycle">
                <SelectValue placeholder="Lifecycle" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All lifecycles</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="published">Published</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={visibilityFilter}
              onValueChange={(value) => {
                setVisibilityFilter(value as VisibilityFilter)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-full" aria-label="Filter by visibility">
                <SelectValue placeholder="Visibility" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All visibilities</SelectItem>
                <SelectItem value="public">Public</SelectItem>
                <SelectItem value="internal">Internal</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={operatedByFilter}
              onValueChange={(value) => {
                setOperatedByFilter(value as OperatedByFilter)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-full" aria-label="Filter by operator">
                <SelectValue placeholder="Operated by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All operators</SelectItem>
                <SelectItem value="in_house">In-House (Curiomiles)</SelectItem>
                <SelectItem value="partner">Partner</SelectItem>
                <SelectItem value="dmc">DMC</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={productTypeFilter}
              onValueChange={(value) => {
                setProductTypeFilter(value as ProductTypeFilter)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-full" aria-label="Filter by product type">
                <SelectValue placeholder="Product type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All product types</SelectItem>
                <SelectItem value="community">Community</SelectItem>
                <SelectItem value="customised">Customised</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={departureModeFilter}
              onValueChange={(value) => {
                setDepartureModeFilter(value as DepartureModeFilter)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-full" aria-label="Filter by departure mode">
                <SelectValue placeholder="Departure mode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All departure modes</SelectItem>
                <SelectItem value="fixed_dates">Fixed Dates</SelectItem>
                <SelectItem value="on_request">On Request</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {hasFilters ? (
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">Filters are applied to the list below.</p>
              <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                Clear search &amp; filters
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {actionError ? (
        <Alert variant="destructive">
          <AlertTitle>Could not publish product</AlertTitle>
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      ) : null}
      {actionNotice ? (
        <Alert>
          <AlertDescription>{actionNotice}</AlertDescription>
        </Alert>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not load products</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setRevision((value) => value + 1)}
            >
              <RefreshCw />
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-64 w-full rounded-xl" />
          ))}
        </div>
      ) : error ? null : products.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
              <Search className="size-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold">
                {hasFilters ? 'No products match your filters' : 'No products yet'}
              </h2>
              <p className="max-w-md text-sm text-muted-foreground">
                {hasFilters
                  ? 'Try a different search term or clear the filters to see the full catalogue.'
                  : 'Add your first product to start building the Curiomiles catalogue.'}
              </p>
            </div>
            {hasFilters ? (
              <Button type="button" variant="outline" onClick={resetFilters}>
                Clear search &amp; filters
              </Button>
            ) : (
              <Button asChild>
                <Link to="/products/new">
                  <Plus />
                  Add a Product
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => {
            const destinations = destinationSummary(product)
            return (
              <Card key={product.id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <h2 className="truncate text-base font-semibold" title={product.title}>
                        {product.title}
                      </h2>
                      <p className="truncate text-xs text-muted-foreground">
                        {product.productCode} · curiomiles.com/trip/{product.slug}
                      </p>
                    </div>
                    <Badge
                      variant={product.lifecycle === 'published' ? 'default' : 'secondary'}
                      className="shrink-0"
                    >
                      {LIFECYCLE_LABELS[product.lifecycle]}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="outline">{PRODUCT_TYPE_LABELS[product.productType]}</Badge>
                    <Badge variant="outline">
                      {DEPARTURE_MODE_LABELS[product.departureMode]}
                    </Badge>
                    <Badge variant="secondary">
                      {OPERATED_BY_LABELS[product.operatedBy]}
                    </Badge>
                    <Badge variant="outline">{VISIBILITY_LABELS[product.visibility]}</Badge>
                    {product.womenOnly ? (
                      <Badge variant="secondary">Women only</Badge>
                    ) : null}
                  </div>

                  <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                    <div className="min-w-0">
                      <dt className="text-muted-foreground">Destinations</dt>
                      <dd className="truncate font-medium" title={destinations.full}>
                        {destinations.short}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-muted-foreground">Age · Group size</dt>
                      <dd className="font-medium">
                        {product.minAge}–{product.maxAge} yrs · {product.minGroupSize}–
                        {product.maxGroupSize} pax
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-muted-foreground">Who it's for</dt>
                      <dd className="truncate" title={joinNames(product.audiences)}>
                        {joinNames(product.audiences)}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-muted-foreground">Themes</dt>
                      <dd className="truncate" title={joinNames(product.themes)}>
                        {joinNames(product.themes)}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-muted-foreground">Event</dt>
                      <dd className="truncate" title={product.eventActivityName ?? undefined}>
                        {product.eventActivityName ?? '—'}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-muted-foreground">Start · End</dt>
                      <dd className="truncate" title={`${product.startPoint || '—'} → ${product.endPoint || '—'}`}>
                        {product.startPoint || '—'} → {product.endPoint || '—'}
                      </dd>
                    </div>
                    <div className="col-span-2 min-w-0">
                      <dt className="text-muted-foreground">Packages</dt>
                      <dd className="truncate" title={packageSummary(product)}>
                        {packageSummary(product)}
                      </dd>
                    </div>
                  </dl>

                  <p className="mt-auto text-[11px] text-muted-foreground">
                    Updated {formatProductDate(product.updatedAt)}
                    {product.lifecycle === 'published' && product.publishedAt
                      ? ` · Published ${formatProductDate(product.publishedAt)}`
                      : ''}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                    <Button asChild variant="outline" size="sm" className="flex-1">
                      <Link to={`/products/${product.id}/edit`}>
                        <Pencil />
                        Edit
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm" className="flex-1">
                      <Link to={`/products/${product.id}/packages`}>
                        <Layers />
                        Packages
                      </Link>
                    </Button>
                    {product.lifecycle === 'draft' ? (
                      <Button
                        type="button"
                        size="sm"
                        className="flex-1"
                        disabled={publishingId === product.id}
                        onClick={() => handlePublish(product)}
                      >
                        <Send />
                        {publishingId === product.id ? 'Publishing...' : 'Publish'}
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {meta && meta.total > 0 && !loading ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {(meta.page - 1) * meta.limit + 1}–
            {Math.min(meta.page * meta.limit, meta.total)} of {meta.total} products
          </p>
          {meta.totalPages > 1 ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {meta.page} of {meta.totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      <ProductOptionsDialog
        open={optionsOpen}
        onOpenChange={setOptionsOpen}
      />
    </div>
  )
}
