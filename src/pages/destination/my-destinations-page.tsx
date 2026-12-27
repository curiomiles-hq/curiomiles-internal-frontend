import {
  Archive,
  CheckCircle2,
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  Upload,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { errorMessage } from '@/api/client'
import {
  listDestinationCategories,
  listDestinations,
  transitionDestination,
} from '@/api/destinations'
import { useAuth } from '@/auth/auth-context'
import { CreateDestinationDialog } from '@/components/destination/create-destination-dialog'
import { DestinationMap } from '@/components/destination/destination-map'
import {
  DestinationStatusBadge,
  PublicationStatusBadge,
  VerificationStatusBadge,
} from '@/components/destination/status-badges'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  formatDate,
  hasValue,
  type Destination,
  type DestinationCategory,
  type DestinationListMeta,
  type DestinationStatus,
} from './destination-data'

interface DestinationFilters {
  q: string
  categoryId: string
  status: string
  publicationStatus: string
}

const INITIAL_FILTERS: DestinationFilters = {
  q: '',
  categoryId: 'all',
  status: 'all',
  publicationStatus: 'all',
}

interface DestinationDetailSheetProps {
  destination: Destination | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

function DetailRow({
  label,
  value,
}: {
  label: string
  value: string | number | null | undefined
}) {
  if (!hasValue(value)) return null
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-2 border-b py-2 text-sm last:border-b-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{value}</dd>
    </div>
  )
}

export function DestinationDetailSheet({
  destination,
  open,
  onOpenChange,
}: DestinationDetailSheetProps) {
  if (!destination) return null
  const locationLine = [
    destination.cityName,
    destination.admin2Name,
    destination.admin1Name,
    destination.countryName,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
      >
        <SheetHeader>
          <SheetTitle>{destination.name}</SheetTitle>
          <SheetDescription>
            {locationLine || destination.countryName}
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-5 overflow-y-auto p-4 pt-0">
          <div className="flex flex-wrap gap-1.5">
            <DestinationStatusBadge status={destination.status} />
            <VerificationStatusBadge status={destination.verificationStatus} />
            <PublicationStatusBadge status={destination.publicationStatus} />
            <Badge variant="outline" className="capitalize">
              {destination.sourceType}
            </Badge>
          </div>

          {destination.shortDescription ? (
            <p className="text-sm text-muted-foreground">
              {destination.shortDescription}
            </p>
          ) : null}

          <DestinationMap
            places={[
              {
                id: destination.id,
                name: destination.name,
                latitude: destination.latitude,
                longitude: destination.longitude,
                subtitle: locationLine,
              },
            ]}
            selectedId={destination.id}
            center={{
              latitude: destination.latitude,
              longitude: destination.longitude,
            }}
            zoom={9}
            className="h-56 w-full"
          />

          <div className="rounded-xl border p-3">
            <dl>
              <DetailRow label="Category" value={destination.category?.name} />
              <DetailRow
                label="Subcategory"
                value={destination.subcategory?.name}
              />
              <DetailRow
                label="Full description"
                value={destination.fullDescription}
              />
              <DetailRow label="Tags" value={destination.tags.join(', ')} />
              <DetailRow
                label="Address / locality"
                value={destination.address}
              />
              <DetailRow
                label="Coordinates"
                value={`${destination.latitude}, ${destination.longitude}`}
              />
              <DetailRow
                label="Best time to visit"
                value={destination.bestTimeToVisit}
              />
              <DetailRow
                label="Highlights"
                value={destination.highlights.join(', ')}
              />
              <DetailRow label="Notes" value={destination.notes} />
              <DetailRow
                label="External reference"
                value={destination.externalReference}
              />
              <DetailRow
                label="Linked place"
                value={destination.geoPlace?.name}
              />
              <DetailRow
                label="GeoNames ID"
                value={
                  destination.geoPlace?.geonameId !== null &&
                  destination.geoPlace?.geonameId !== undefined
                    ? destination.geoPlace.geonameId
                    : null
                }
              />
              <DetailRow
                label="Creator"
                value={destination.creator?.name ?? destination.createdBy}
              />
              <DetailRow
                label="Created"
                value={formatDate(destination.createdAt)}
              />
              <DetailRow
                label="Last updated"
                value={formatDate(destination.updatedAt)}
              />
              <DetailRow
                label="Verified"
                value={formatDate(destination.verifiedAt)}
              />
              <DetailRow
                label="Published"
                value={formatDate(destination.publishedAt)}
              />
              <DetailRow
                label="Archived"
                value={formatDate(destination.archivedAt)}
              />
            </dl>
          </div>

          {destination.images.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Images
              </p>
              <ul className="space-y-1 text-sm">
                {destination.images.map((image, index) => (
                  <li key={`${image.url}-${index}`} className="break-all">
                    <a
                      href={image.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {image.alt || image.url}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  )
}

export function MyDestinationsPage() {
  const { can } = useAuth()
  const [filters, setFilters] = useState<DestinationFilters>(INITIAL_FILTERS)
  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [meta, setMeta] = useState<DestinationListMeta | null>(null)
  const [categories, setCategories] = useState<DestinationCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Destination | null>(null)
  const [viewing, setViewing] = useState<Destination | null>(null)
  const [actionId, setActionId] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    listDestinationCategories(true, controller.signal)
      .then((result) => {
        if (!cancelled) setCategories(result.data)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [reloadToken])

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    const timer = window.setTimeout(() => {
      setLoading(true)
      setError(null)
      listDestinations(
        {
          page,
          limit,
          q: filters.q.trim() || undefined,
          categoryId:
            filters.categoryId !== 'all' ? filters.categoryId : undefined,
          status:
            filters.status !== 'all'
              ? (filters.status as DestinationStatus)
              : undefined,
          publicationStatus:
            filters.publicationStatus !== 'all'
              ? (filters.publicationStatus as Destination['publicationStatus'])
              : undefined,
        },
        controller.signal,
      )
        .then((result) => {
          if (cancelled) return
          setDestinations(result.data)
          setMeta(result.meta)
        })
        .catch((loadError: unknown) => {
          if (cancelled) return
          if (
            loadError instanceof DOMException &&
            loadError.name === 'AbortError'
          )
            return
          setError(errorMessage(loadError))
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [filters, limit, page, reloadToken])

  const categoryName = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )

  const handleAction = async (
    destination: Destination,
    action: 'submit-review' | 'verify' | 'publish' | 'archive',
  ) => {
    setActionId(destination.id)
    setError(null)
    try {
      const updated = await transitionDestination(destination.id, action)
      setDestinations((current) =>
        current.map((item) => (item.id === destination.id ? updated : item)),
      )
      if (viewing?.id === destination.id) setViewing(updated)
    } catch (actionError) {
      setError(errorMessage(actionError))
    } finally {
      setActionId(null)
    }
  }

  const openCreate = () => {
    setEditing(null)
    setDialogOpen(true)
  }

  const openEdit = (destination: Destination) => {
    setEditing(destination)
    setDialogOpen(true)
  }

  const handleSaved = (saved: Destination) => {
    setDialogOpen(false)
    setEditing(null)
    if (!editing) setPage(1)
    setViewing((current) => (current?.id === saved.id ? saved : current))
    setReloadToken((token) => token + 1)
  }

  const total = meta?.total ?? 0
  const totalPages = meta?.totalPages ?? 0
  const activeFilterCount = Object.entries(filters).filter(([key, value]) =>
    key === 'q' ? value.trim().length > 0 : value !== 'all',
  ).length
  const canCreate = can('destination.create')

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Destination
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            My Destinations
          </h1>
          <p className="text-sm text-muted-foreground">
            Curate, review, verify, publish, and archive Curiomiles
            destinations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">
            {total} {total === 1 ? 'destination' : 'destinations'}
          </Badge>
          {canCreate ? (
            <Button type="button" onClick={openCreate}>
              <Plus />
              Create Destination
            </Button>
          ) : null}
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search destinations"
              placeholder="Search destinations by name, state, district, city..."
              className="pl-8"
              value={filters.q}
              onChange={(event) => {
                setFilters((current) => ({
                  ...current,
                  q: event.target.value,
                }))
                setPage(1)
              }}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Category</Label>
              <Select
                value={filters.categoryId}
                onValueChange={(value) => {
                  setFilters((current) => ({ ...current, categoryId: value }))
                  setPage(1)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.parentName
                        ? `${category.parentName} / ${category.name}`
                        : category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                Workflow status
              </Label>
              <Select
                value={filters.status}
                onValueChange={(value) => {
                  setFilters((current) => ({ ...current, status: value }))
                  setPage(1)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="pending_review">Pending review</SelectItem>
                  <SelectItem value="verified">Verified</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                Publication status
              </Label>
              <Select
                value={filters.publicationStatus}
                onValueChange={(value) => {
                  setFilters((current) => ({
                    ...current,
                    publicationStatus: value,
                  }))
                  setPage(1)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              {activeFilterCount > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setFilters(INITIAL_FILTERS)
                    setPage(1)
                  }}
                >
                  <RotateCcw className="size-3.5" />
                  Clear filters ({activeFilterCount})
                </Button>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Something went wrong</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-3">
            {error}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadToken((token) => token + 1)}
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardContent className="p-0">
          {loading && destinations.length === 0 ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-12 w-full" />
              ))}
            </div>
          ) : destinations.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              <p>No curated destinations found.</p>
              {canCreate ? (
                <p className="mt-1">
                  Create your first destination to get started.
                </p>
              ) : null}
            </div>
          ) : (
            <div
              className={loading ? 'opacity-60 transition-opacity' : ''}
              aria-busy={loading}
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Destination name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>Administrative location</TableHead>
                    <TableHead>Creator</TableHead>
                    <TableHead>Verification</TableHead>
                    <TableHead>Publication</TableHead>
                    <TableHead>Last updated</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {destinations.map((destination) => {
                    const busy = actionId === destination.id
                    const canUpdate = can('destination.update')
                    return (
                      <TableRow key={destination.id}>
                        <TableCell className="min-w-48">
                          <button
                            type="button"
                            className="text-left font-medium hover:underline"
                            onClick={() => setViewing(destination)}
                          >
                            {destination.name}
                          </button>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {[
                              destination.cityName,
                              destination.admin2Name,
                              destination.admin1Name,
                            ]
                              .filter(Boolean)
                              .join(', ')}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <Badge variant="secondary" className="w-fit">
                              {destination.category?.name ??
                                categoryName.get(destination.categoryId)
                                  ?.name ??
                                '—'}
                            </Badge>
                            {destination.subcategory ? (
                              <span className="text-xs text-muted-foreground">
                                {destination.subcategory.name}
                              </span>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {destination.countryName}
                        </TableCell>
                        <TableCell className="min-w-40 text-sm">
                          {[
                            destination.admin1Name,
                            destination.admin2Name,
                            destination.cityName,
                          ]
                            .filter(Boolean)
                            .join(' / ') || '—'}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm">
                          {destination.creator?.name ?? destination.createdBy}
                        </TableCell>
                        <TableCell>
                          <VerificationStatusBadge
                            status={destination.verificationStatus}
                          />
                        </TableCell>
                        <TableCell>
                          <PublicationStatusBadge
                            status={destination.publicationStatus}
                          />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                          {formatDate(destination.updatedAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label="View destination"
                              onClick={() => setViewing(destination)}
                            >
                              <Eye />
                            </Button>
                            {canUpdate ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label="Edit destination"
                                onClick={() => openEdit(destination)}
                                disabled={busy}
                              >
                                <Pencil />
                              </Button>
                            ) : null}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label="Destination workflow actions"
                                  disabled={busy}
                                >
                                  <MoreHorizontal />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => setViewing(destination)}
                                >
                                  <Eye /> View details
                                </DropdownMenuItem>
                                {canUpdate &&
                                (destination.status === 'draft' ||
                                  destination.status === 'archived') ? (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      void handleAction(
                                        destination,
                                        'submit-review',
                                      )
                                    }
                                  >
                                    <Send /> Submit for review
                                  </DropdownMenuItem>
                                ) : null}
                                {can('destination.verify') &&
                                destination.status === 'pending_review' ? (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      void handleAction(destination, 'verify')
                                    }
                                  >
                                    <CheckCircle2 /> Verify
                                  </DropdownMenuItem>
                                ) : null}
                                {can('destination.publish') &&
                                destination.status === 'verified' ? (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      void handleAction(destination, 'publish')
                                    }
                                  >
                                    <Upload /> Publish
                                  </DropdownMenuItem>
                                ) : null}
                                {can('destination.archive') &&
                                destination.status !== 'archived' ? (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      variant="destructive"
                                      onClick={() =>
                                        void handleAction(
                                          destination,
                                          'archive',
                                        )
                                      }
                                    >
                                      <Archive /> Archive
                                    </DropdownMenuItem>
                                  </>
                                ) : null}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 ? (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                onClick={(event) => {
                  event.preventDefault()
                  setPage((current) => Math.max(1, current - 1))
                }}
              />
            </PaginationItem>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (pageNumber) => (
                <PaginationItem key={pageNumber}>
                  <PaginationLink
                    href="#"
                    isActive={pageNumber === page}
                    onClick={(event) => {
                      event.preventDefault()
                      setPage(pageNumber)
                    }}
                  >
                    {pageNumber}
                  </PaginationLink>
                </PaginationItem>
              ),
            )}
            <PaginationItem>
              <PaginationNext
                href="#"
                onClick={(event) => {
                  event.preventDefault()
                  setPage((current) => Math.min(totalPages, current + 1))
                }}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      ) : null}

      <DestinationDetailSheet
        destination={viewing}
        open={Boolean(viewing)}
        onOpenChange={(open) => {
          if (!open) setViewing(null)
        }}
      />

      <CreateDestinationDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setEditing(null)
        }}
        categories={categories}
        destination={editing}
        onSaved={handleSaved}
      />
    </div>
  )
}
