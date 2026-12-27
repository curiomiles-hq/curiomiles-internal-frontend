import { Eye, RotateCcw, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { errorMessage } from '@/api/client'
import {
  listCountryAdministrativeAreas,
  listCountries,
  listFeatureClasses,
  listFeatureCodes,
  listGeoPlaces,
} from '@/api/geo'
import { useAuth } from '@/auth/auth-context'
import { PlaceDetailPanel } from '@/components/destination/place-detail-panel'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
import type {
  Country,
  GeoFeatureClass,
  GeoFeatureCode,
  GeoListMeta,
  GeoPlaceSummary,
} from './destination-data'
import { formatNumber } from './destination-data'

interface PlaceFilters {
  q: string
  featureClass: string
  featureCode: string
  countryCode: string
  admin1Code: string
  dataSource: string
  verificationStatus: string
}

const INITIAL_FILTERS: PlaceFilters = {
  q: '',
  featureClass: 'all',
  featureCode: 'all',
  countryCode: 'all',
  admin1Code: 'all',
  dataSource: 'all',
  verificationStatus: 'all',
}

const PAGE_SIZE_OPTIONS = [10, 20, 50]

export function DestinationPlacesPage() {
  const { can } = useAuth()
  const [filters, setFilters] = useState<PlaceFilters>(INITIAL_FILTERS)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [places, setPlaces] = useState<GeoPlaceSummary[]>([])
  const [meta, setMeta] = useState<GeoListMeta | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null)

  const [featureClasses, setFeatureClasses] = useState<GeoFeatureClass[]>([])
  const [featureCodes, setFeatureCodes] = useState<GeoFeatureCode[]>([])
  const [countries, setCountries] = useState<Country[]>([])
  const [admin1Areas, setAdmin1Areas] = useState<GeoPlaceSummary[]>([])

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    Promise.all([
      listFeatureClasses(controller.signal),
      listFeatureCodes(undefined, controller.signal),
      listCountries({ page: 1, limit: 500 }, controller.signal),
    ])
      .then(([classes, codes, countryResult]) => {
        if (cancelled) return
        setFeatureClasses(classes.data)
        setFeatureCodes(codes.data)
        setCountries(countryResult.data)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [])

  const selectedCountry = useMemo(
    () => countries.find((country) => country.code === filters.countryCode),
    [countries, filters.countryCode],
  )

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    if (!selectedCountry) {
      setAdmin1Areas([])
      return
    }
    listCountryAdministrativeAreas(
      selectedCountry.id,
      { level: 1, limit: 100 },
      controller.signal,
    )
      .then((result) => {
        if (!cancelled) setAdmin1Areas(result.data)
      })
      .catch(() => {
        if (!cancelled) setAdmin1Areas([])
      })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [selectedCountry])

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    const timer = window.setTimeout(() => {
      setLoading(true)
      setError(null)
      listGeoPlaces(
        {
          q: filters.q.trim() || undefined,
          page,
          limit,
          featureClass:
            filters.featureClass !== 'all' ? filters.featureClass : undefined,
          featureCode:
            filters.featureCode !== 'all' ? filters.featureCode : undefined,
          countryCode:
            filters.countryCode !== 'all' ? filters.countryCode : undefined,
          admin1Code:
            filters.admin1Code !== 'all' ? filters.admin1Code : undefined,
          dataSource:
            filters.dataSource !== 'all' ? filters.dataSource : undefined,
          verificationStatus:
            filters.verificationStatus !== 'all'
              ? filters.verificationStatus
              : undefined,
        },
        controller.signal,
      )
        .then((response) => {
          if (cancelled) return
          setPlaces(response.data)
          setMeta(response.meta)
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

  const filteredFeatureCodes = useMemo(
    () =>
      filters.featureClass === 'all'
        ? featureCodes
        : featureCodes.filter(
            (code) => code.classCode === filters.featureClass,
          ),
    [featureCodes, filters.featureClass],
  )

  const updateFilter = <Key extends keyof PlaceFilters>(
    key: Key,
    value: PlaceFilters[Key],
  ) => {
    setFilters((current) => ({
      ...current,
      [key]: value,
      ...(key === 'featureClass' ? { featureCode: 'all' } : {}),
      ...(key === 'countryCode' ? { admin1Code: 'all' } : {}),
    }))
    setPage(1)
  }

  const activeFilterCount = Object.entries(filters).filter(([key, value]) => {
    if (key === 'q') return value.trim().length > 0
    return value !== 'all'
  }).length

  const total = meta?.total ?? 0
  const totalPages = meta?.totalPages ?? 0
  const startIndex = total === 0 ? 0 : (page - 1) * limit + 1
  const endIndex = Math.min(total, page * limit)

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Destination
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            All Places
          </h1>
          <p className="text-sm text-muted-foreground">
            Browse the imported geographical master and internal places.
          </p>
        </div>
        <Badge variant="secondary">
          {formatNumber(total)} {total === 1 ? 'record' : 'records'}
        </Badge>
      </div>

      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search places"
              placeholder="Search by name, alternate name, prefix, or tokens..."
              className="pl-8"
              value={filters.q}
              onChange={(event) => updateFilter('q', event.target.value)}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                Feature class
              </Label>
              <Select
                value={filters.featureClass}
                onValueChange={(value) => updateFilter('featureClass', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All classes</SelectItem>
                  {featureClasses.map((item) => (
                    <SelectItem key={item.code} value={item.code}>
                      {item.code} · {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                Feature code
              </Label>
              <Select
                value={filters.featureCode}
                onValueChange={(value) => updateFilter('featureCode', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="all">All codes</SelectItem>
                  {filteredFeatureCodes.map((code) => (
                    <SelectItem key={code.id} value={code.code}>
                      {code.code} · {code.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Country</Label>
              <Select
                value={filters.countryCode}
                onValueChange={(value) => updateFilter('countryCode', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All countries</SelectItem>
                  {countries.map((country) => (
                    <SelectItem key={country.code} value={country.code}>
                      {country.name} ({country.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                Administrative area
              </Label>
              <Select
                value={filters.admin1Code}
                onValueChange={(value) => updateFilter('admin1Code', value)}
                disabled={!selectedCountry}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="all">All states / regions</SelectItem>
                  {admin1Areas.map((area) => (
                    <SelectItem
                      key={area.id}
                      value={area.admin1Code || area.id}
                    >
                      {area.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                Data source
              </Label>
              <Select
                value={filters.dataSource}
                onValueChange={(value) => updateFilter('dataSource', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All sources</SelectItem>
                  <SelectItem value="geonames">GeoNames</SelectItem>
                  <SelectItem value="internal">Internal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                Verification
              </Label>
              <Select
                value={filters.verificationStatus}
                onValueChange={(value) =>
                  updateFilter('verificationStatus', value)
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="unverified">Unverified</SelectItem>
                  <SelectItem value="verified">Verified</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {total === 0
                ? 'No records'
                : `Showing ${startIndex}–${endIndex} of ${formatNumber(total)}`}
            </span>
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
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not load places</AlertTitle>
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
          {loading && places.length === 0 ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 8 }, (_, index) => (
                <Skeleton key={index} className="h-10 w-full" />
              ))}
            </div>
          ) : places.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              <p>No geographical places found.</p>
              {can('destination.import.manage') ? (
                <p className="mt-1">
                  Import GeoNames data from{' '}
                  <Link
                    to="/destination/imports"
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    Import Management
                  </Link>
                  .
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
                    <TableHead>Name</TableHead>
                    <TableHead>Feature class</TableHead>
                    <TableHead>Feature type</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>State / region</TableHead>
                    <TableHead>District</TableHead>
                    <TableHead className="text-right">Population</TableHead>
                    <TableHead>Coordinates</TableHead>
                    <TableHead>Data source</TableHead>
                    <TableHead>Verification</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {places.map((place) => (
                    <TableRow
                      key={place.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedPlaceId(place.id)}
                    >
                      <TableCell className="min-w-44 font-medium">
                        {place.name}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{place.featureClass}</Badge>
                      </TableCell>
                      <TableCell className="min-w-36">
                        <span className="block text-sm">
                          {place.featureCodeName}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {place.featureCode}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {place.countryName}
                      </TableCell>
                      <TableCell>{place.admin1Name || '—'}</TableCell>
                      <TableCell>{place.admin2Name || '—'}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {place.population > 0
                          ? formatNumber(place.population)
                          : '—'}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {place.latitude.toFixed(4)},{' '}
                        {place.longitude.toFixed(4)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {place.dataSource === 'internal'
                            ? 'Internal'
                            : 'GeoNames'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            place.verificationStatus === 'verified'
                              ? 'default'
                              : place.verificationStatus === 'rejected'
                                ? 'destructive'
                                : 'secondary'
                          }
                        >
                          {place.verificationStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={(event) => {
                            event.stopPropagation()
                            setSelectedPlaceId(place.id)
                          }}
                        >
                          <Eye />
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Rows per page</span>
          <Select
            value={String(limit)}
            onValueChange={(value) => {
              setLimit(Number(value))
              setPage(1)
            }}
          >
            <SelectTrigger size="sm" className="w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZE_OPTIONS.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {totalPages > 1 ? (
          <Pagination className="mx-0 w-auto">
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
              {Array.from({ length: Math.min(totalPages, 5) }, (_, index) => {
                const windowStart = Math.max(
                  1,
                  Math.min(page - 2, totalPages - 4),
                )
                const pageNumber = windowStart + index
                return (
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
                )
              })}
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
      </div>

      <Sheet
        open={Boolean(selectedPlaceId)}
        onOpenChange={(open) => {
          if (!open) setSelectedPlaceId(null)
        }}
      >
        <SheetContent
          side="right"
          className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
        >
          <SheetHeader>
            <SheetTitle>Place details</SheetTitle>
            <SheetDescription>
              Full geographical record, provenance, names, and relationships.
            </SheetDescription>
          </SheetHeader>
          <div className="overflow-y-auto p-4 pt-0">
            <PlaceDetailPanel placeId={selectedPlaceId} compact />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
